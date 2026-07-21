import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import api from '../../api/axios';
import { useAuth } from '../../contexts/AuthContext';
import { Send, Loader2, WifiOff, AlertCircle } from 'lucide-react';

const MatchChat = ({ matchId }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // connecting, connected, reconnecting, disconnected, error
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const scrollContainerRef = useRef(null);
  // Keep track of scroll position to prevent jumpiness on older messages, although in this simple implementation
  // we are just auto-scrolling to bottom on new live messages.
  
  // Format timestamps
  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // 1. Fetch Chat History
  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      try {
        setIsLoadingHistory(true);
        const res = await api.get(`/matches/${matchId}/messages`);
        if (!isMounted) return;
        setMessages(res.data.data.messages || []);
        setIsLoadingHistory(false);
        // Scroll to bottom immediately after loading history
        setTimeout(() => {
          if (isMounted && messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'auto' });
          }
        }, 100);
      } catch (err) {
        if (!isMounted) return;
        console.error('Error fetching chat history:', err);
        setErrorMsg(err.response?.data?.message || 'Failed to load chat history.');
        setIsLoadingHistory(false);
      }
    };

    if (matchId && user) {
      fetchHistory();
    }
    return () => { isMounted = false; };
  }, [matchId, user]);

  // 2. Initialize Socket.IO connection
  useEffect(() => {
    if (!matchId || isLoadingHistory) return;

    // We use the same base URL as our api, but we just grab the origin
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const socketUrl = API_URL.startsWith('http') ? new URL(API_URL).origin : '';

    const socket = io(socketUrl, {
      withCredentials: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnectionStatus('connected');
      setErrorMsg('');
      
      // Join the match room
      socket.emit('join_match_room', { matchId }, (response) => {
        if (response?.status === 'error') {
          setErrorMsg(response.message);
          setConnectionStatus('error');
        }
      });
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
      setConnectionStatus('disconnected');
    });

    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') {
        // the disconnection was initiated by the server, you need to reconnect manually
        socket.connect();
      }
      setConnectionStatus('disconnected');
    });

    socket.on('io.reconnect_attempt', () => {
      setConnectionStatus('reconnecting');
    });

    // Listen for new messages
    socket.on('receive_message', (message) => {
      setMessages((prev) => {
        // Prevent duplicate messages just in case
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
      // Delay scrolling slightly to allow DOM to update
      setTimeout(scrollToBottom, 50);
    });

    // Cleanup on unmount
    return () => {
      socket.off('connect');
      socket.off('connect_error');
      socket.off('disconnect');
      socket.off('receive_message');
      socketRef.current.disconnect();
    };
  }, [matchId, isLoadingHistory]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || connectionStatus !== 'connected' || !socketRef.current) return;

    const socket = socketRef.current;
    
    socket.emit('send_message', { matchId, content: newMessage.trim() }, (response) => {
      if (response?.status === 'error') {
        setErrorMsg(response.message);
      }
    });

    setNewMessage('');
  };

  return (
    <div className="flex h-[500px] flex-col rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 shadow-xl backdrop-blur-md overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 bg-gray-900/50 p-4">
        <h3 className="text-lg font-bold text-plyx-white">Match Chat</h3>
        <div className="flex items-center gap-2 text-sm">
          {connectionStatus === 'connected' && (
            <span className="flex items-center gap-1.5 text-plyx-green">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-plyx-green opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-plyx-green"></span>
              </span>
              Live
            </span>
          )}
          {connectionStatus === 'connecting' && <span className="text-gray-400">Connecting...</span>}
          {connectionStatus === 'reconnecting' && <span className="text-yellow-400">Reconnecting...</span>}
          {connectionStatus === 'disconnected' && (
            <span className="flex items-center gap-1 text-red-400">
              <WifiOff className="h-4 w-4" /> Disconnected
            </span>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
        {isLoadingHistory ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-plyx-green" />
          </div>
        ) : errorMsg ? (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
            <AlertCircle className="h-10 w-10 text-red-500" />
            <p className="text-gray-300">{errorMsg}</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-gray-500">No messages yet. Say hi to the group!</p>
          </div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.senderId === user?.id;
            const showAvatar = !isMe && (index === 0 || messages[index - 1].senderId !== msg.senderId);

            return (
              <div key={msg.id} className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex max-w-[80%] gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar for others */}
                  {!isMe && (
                    <div className="flex-shrink-0 w-8">
                      {showAvatar && (
                        <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold text-plyx-green overflow-hidden">
                          {msg.sender?.profile?.avatarUrl ? (
                            <img src={msg.sender.profile.avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                          ) : (
                            msg.sender?.profile?.name?.[0] || 'U'
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Bubble */}
                  <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    {!isMe && showAvatar && (
                      <span className="text-xs text-gray-400 mb-1 ml-1">{msg.sender?.profile?.name || 'Unknown'}</span>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-2 ${
                        isMe
                          ? 'bg-plyx-green text-black rounded-tr-sm'
                          : 'bg-gray-800 text-plyx-white rounded-tl-sm'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                    </div>
                    <span className="text-[10px] text-gray-500 mt-1 px-1">
                      {formatTime(msg.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="border-t border-gray-800 bg-gray-900/50 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            disabled={connectionStatus !== 'connected' || !!errorMsg}
            placeholder={
              connectionStatus !== 'connected'
                ? 'Connecting to chat...'
                : 'Type a message...'
            }
            className="flex-1 rounded-xl border border-gray-700 bg-gray-800 px-4 py-2.5 text-sm text-plyx-white placeholder-gray-500 focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || connectionStatus !== 'connected'}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-plyx-green text-black transition-colors hover:bg-plyx-green/90 disabled:opacity-50 disabled:hover:bg-plyx-green"
          >
            <Send className="h-5 w-5 ml-0.5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default MatchChat;
