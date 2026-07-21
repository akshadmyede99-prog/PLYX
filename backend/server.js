import express from 'express';
import { createServer } from 'http';
import { initSocket } from './src/config/socket.js';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import authRouter from './src/modules/auth/auth.routes.js';
import profileRouter from './src/modules/profile/profile.routes.js';
import sportsRouter from './src/modules/sports/sports.routes.js';
import matchesRouter from './src/modules/matches/matches.routes.js';
import dashboardRouter from './src/modules/dashboard/dashboard.routes.js';
import notificationsRouter from './src/modules/notifications/notifications.routes.js';
import ratingsRouter from './src/modules/ratings/ratings.routes.js';

// Load environment variables from .env file
dotenv.config();

// Startup Sanity Check: Ensure critical configurations are loaded before starting the process
const REQUIRED_ENV = ['DATABASE_URL', 'JWT_SECRET'];
const missingEnv = REQUIRED_ENV.filter((envVar) => !process.env[envVar]);

if (missingEnv.length > 0) {
  console.error(`[FATAL ERROR] Server startup failed. Missing environment variables: ${missingEnv.join(', ')}`);
  process.exit(1);
}

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 5000;

// Initialize Socket.IO
initSocket(httpServer);

// Middleware

// Helmet for secure HTTP headers
app.use(helmet());

// Logging: 'dev' for development, 'combined' for production
if (process.env.NODE_ENV === 'production') {
  app.use(morgan('combined'));
} else {
  app.use(morgan('dev'));
}

// Global API Rate Limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 150, // Limit each IP to 150 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    status: 'fail',
    message: 'Too many requests from this IP, please try again after 15 minutes'
  }
});

// Apply the rate limiting middleware to all API calls
app.use('/api/', globalLimiter);

// Enable CORS so the React frontend can communicate with our API
app.use(cors({
  origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:5176', 'http://localhost:5177'],
  credentials: true
}));

// Parse JSON request bodies
app.use(express.json());

// Parse Cookies sent by client
app.use(cookieParser());

// Parse URL-encoded request bodies
app.use(express.urlencoded({ extended: true }));

// Mounting Feature Routes
app.use('/api/auth', authRouter);
app.use('/api/profiles', profileRouter);
app.use('/api/sports', sportsRouter);
app.use('/api/matches', matchesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/ratings', ratingsRouter);

// Health check endpoint - used to verify the server status
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'PLYX Backend API is running smoothly',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 404 handler for undefined routes
app.use((req, res, next) => {
  res.status(404).json({
    status: 'fail',
    message: `Route ${req.originalUrl} not found`
  });
});

// Global error handler middleware
app.use((err, req, res, next) => {
  console.error('Error Details:', err);

  const statusCode = err.status || 500;
  
  // Secure error messaging: only expose message details for operational (4xx) errors.
  // Unexpected server errors (500) return a generic message to prevent data leaks.
  const responseMessage = statusCode >= 500 
    ? 'Internal Server Error' 
    : err.message;

  res.status(statusCode).json({
    status: statusCode >= 500 ? 'error' : 'fail',
    message: responseMessage
  });
});

// Start listening for requests on httpServer instead of app
const server = httpServer.listen(PORT, () => {
  console.log(`[PLYX Server] Running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Graceful Shutdown Handling
const shutdown = () => {
  console.log('Shutting down server gracefully...');
  server.close(async () => {
    console.log('HTTP server closed.');
    // Close Prisma connections
    try {
      const { default: prisma } = await import('./src/config/db.js');
      await prisma.$disconnect();
      console.log('Database connection closed.');
      process.exit(0);
    } catch (err) {
      console.error('Error during database disconnection:', err);
      process.exit(1);
    }
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
