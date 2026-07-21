import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import prisma from './db.js';

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:5177'],
      credentials: true
    }
  });

  // Socket Authentication Middleware
  io.use(async (socket, next) => {
    try {
      // Extract token from cookie string (since it's an HTTP-only cookie)
      const cookieString = socket.handshake.headers.cookie;
      if (!cookieString) {
        return next(new Error('Authentication error: No cookies found'));
      }
      
      const token = cookieString.split('; ').find(row => row.startsWith('token='))?.split('=')[1];
      if (!token) {
        return next(new Error('Authentication error: Token missing in cookies'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.id }
      });

      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      // Attach user to socket for access in event listeners
      socket.user = user;
      next();
    } catch (err) {
      console.error('Socket Auth Error:', err.message);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.user.id} (${socket.id})`);

    // Handle joining a match chat room
    socket.on('join_match_room', async ({ matchId }, callback) => {
      try {
        // Verify user is authorized (Organizer or ACCEPTED Participant)
        const match = await prisma.match.findUnique({
          where: { id: matchId },
          include: {
            participations: {
              where: {
                userId: socket.user.id,
                status: 'ACCEPTED'
              }
            }
          }
        });

        if (!match) {
          if (callback) callback({ status: 'error', message: 'Match not found' });
          return;
        }

        const isOrganizer = match.organizerId === socket.user.id;
        const isParticipant = match.participations.length > 0;

        if (!isOrganizer && !isParticipant) {
          if (callback) callback({ status: 'error', message: 'Unauthorized to join this chat' });
          return;
        }

        // Leave previous rooms if necessary (optional, if user switches rooms)
        for (const room of socket.rooms) {
          if (room !== socket.id) socket.leave(room);
        }

        const roomName = `match_${matchId}`;
        socket.join(roomName);
        console.log(`[Socket] User ${socket.user.id} joined room ${roomName}`);
        
        if (callback) callback({ status: 'success' });
      } catch (err) {
        console.error('Socket Join Room Error:', err);
        if (callback) callback({ status: 'error', message: 'Internal server error' });
      }
    });

    // Handle sending a message
    socket.on('send_message', async (data, callback) => {
      try {
        const { matchId, content } = data;
        
        if (!content || !content.trim()) {
          if (callback) callback({ status: 'error', message: 'Message cannot be empty' });
          return;
        }

        // Verify the socket is in the room
        const roomName = `match_${matchId}`;
        if (!socket.rooms.has(roomName)) {
          if (callback) callback({ status: 'error', message: 'You have not joined this chat room' });
          return;
        }

        // Save to DB
        const message = await prisma.message.create({
          data: {
            matchId,
            senderId: socket.user.id,
            content: content.trim()
          },
          include: {
            sender: {
              select: {
                id: true,
                profile: {
                  select: { name: true, avatarUrl: true }
                }
              }
            }
          }
        });

        // Broadcast to room
        io.to(roomName).emit('receive_message', message);
        
        if (callback) callback({ status: 'success' });
      } catch (err) {
        console.error('Socket Send Message Error:', err);
        if (callback) callback({ status: 'error', message: 'Failed to send message' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${socket.user.id} (${socket.id})`);
    });
  });
};

export const getIo = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};
