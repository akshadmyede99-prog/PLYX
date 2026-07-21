import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Bell, Check, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

const Notifications = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });
  
  const [currentPage, setCurrentPage] = useState(1);

  const fetchNotifications = async (page = 1) => {
    setIsLoading(true);
    try {
      const response = await api.get(`/notifications?page=${page}&limit=10`);
      if (response.data.status === 'success') {
        setNotifications(response.data.data.notifications);
        setPagination(response.data.data.pagination);
      }
    } catch (error) {
      showToast('error', 'Failed to load notifications.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications(currentPage);
  }, [currentPage]);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const handleMarkAsRead = async (id) => {
    setActionLoading(true);
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (error) {
      showToast('error', 'Failed to mark notification as read.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    setActionLoading(true);
    try {
      await api.patch('/notifications/read-all');
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
      showToast('success', 'All notifications marked as read.');
    } catch (error) {
      showToast('error', 'Failed to mark all as read.');
    } finally {
      setActionLoading(false);
    }
  };

  const hasUnread = notifications.some(n => !n.isRead);

  return (
    <div className="mx-auto max-w-3xl pb-12 relative">
      {/* Toast Notification */}
      {toast.text && (
        <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 shadow-xl transition-all ${toast.type === 'success' ? 'bg-plyx-green text-black' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium text-sm">{toast.text}</span>
        </div>
      )}

      <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-plyx-white flex items-center gap-3">
            <Bell className="h-8 w-8 text-plyx-green" />
            Notifications
          </h1>
          <p className="mt-2 text-gray-400">Stay updated on your matches and requests.</p>
        </div>
        {notifications.length > 0 && hasUnread && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={actionLoading}
            className="flex items-center gap-2 rounded-md bg-plyx-black-lighter px-4 py-2 text-sm font-medium text-plyx-white transition-colors hover:bg-gray-800 disabled:opacity-50"
          >
            <Check className="h-4 w-4 text-plyx-green" />
            Mark all as read
          </button>
        )}
      </header>

      <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 shadow-xl backdrop-blur-md overflow-hidden">
        {isLoading ? (
          /* Loading Skeletons */
          <div className="divide-y divide-gray-800/50">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="p-6 animate-pulse flex items-start gap-4">
                <div className="h-2 w-2 mt-2 rounded-full bg-gray-700"></div>
                <div className="space-y-3 flex-1">
                  <div className="h-4 w-1/3 bg-gray-700 rounded"></div>
                  <div className="h-3 w-3/4 bg-gray-800 rounded"></div>
                  <div className="h-2 w-20 bg-gray-800 rounded mt-2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center">
            <Bell className="mx-auto h-12 w-12 text-gray-700 mb-4" />
            <h3 className="text-lg font-medium text-plyx-white">No notifications yet</h3>
            <p className="text-gray-500 mt-1">When players join your matches or your requests are accepted, you'll be notified here.</p>
          </div>
        ) : (
          /* Notifications List */
          <div className="divide-y divide-gray-800">
            {notifications.map((notif) => (
              <div 
                key={notif.id} 
                className={`p-6 flex items-start gap-4 transition-colors ${notif.isRead ? 'bg-transparent' : 'bg-plyx-green/5'}`}
              >
                {/* Unread Indicator */}
                <div className="mt-1.5 flex-shrink-0">
                  {notif.isRead ? (
                    <div className="h-2.5 w-2.5 rounded-full border border-gray-600"></div>
                  ) : (
                    <div className="h-2.5 w-2.5 rounded-full bg-plyx-green shadow-[0_0_8px_rgba(38,255,0,0.8)]"></div>
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-4">
                    <h4 className={`text-base font-semibold ${notif.isRead ? 'text-gray-300' : 'text-plyx-white'}`}>
                      {notif.title}
                    </h4>
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className={`mt-1 text-sm ${notif.isRead ? 'text-gray-500' : 'text-gray-300'}`}>
                    {notif.message}
                  </p>
                  
                  <div className="mt-4 flex items-center gap-3">
                    {notif.matchId && (
                      <button
                        onClick={() => navigate(`/matches/${notif.matchId}`)}
                        className="text-xs font-medium text-plyx-green hover:underline"
                      >
                        View Match
                      </button>
                    )}
                    
                    {!notif.isRead && (
                      <button
                        onClick={() => handleMarkAsRead(notif.id)}
                        disabled={actionLoading}
                        className="text-xs font-medium text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {!isLoading && pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between border-t border-gray-800 pt-4">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1 || isLoading}
            className="flex items-center gap-1 text-sm font-medium text-gray-400 hover:text-plyx-green disabled:opacity-50 transition-colors"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          
          <span className="text-sm text-gray-500">
            Page <span className="font-medium text-plyx-white">{currentPage}</span> of <span className="font-medium text-plyx-white">{pagination.totalPages}</span>
          </span>
          
          <button
            onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
            disabled={currentPage === pagination.totalPages || isLoading}
            className="flex items-center gap-1 text-sm font-medium text-gray-400 hover:text-plyx-green disabled:opacity-50 transition-colors"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default Notifications;
