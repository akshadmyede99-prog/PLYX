import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Trophy, Calendar, MapPin, Users, Check, X, Loader2, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

const MyMatches = () => {
  const [activeTab, setActiveTab] = useState('created');
  
  const [createdMatches, setCreatedMatches] = useState([]);
  const [joinedMatches, setJoinedMatches] = useState([]);
  const [requests, setRequests] = useState([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [confirmDialog, setConfirmDialog] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      if (activeTab === 'created') {
        const res = await api.get('/dashboard/created');
        setCreatedMatches(res.data.data.matches);
      } else if (activeTab === 'joined') {
        const res = await api.get('/dashboard/joined');
        setJoinedMatches(res.data.data.matches);
      } else if (activeTab === 'requests') {
        const res = await api.get('/dashboard/requests');
        setRequests(res.data.data.requests);
      }
    } catch (error) {
      showToast('error', 'Failed to fetch data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const handleActionClick = (request, status) => {
    setConfirmDialog({ request, status });
  };

  const confirmAction = async () => {
    if (!confirmDialog) return;
    
    setActionLoading(true);
    const { request, status } = confirmDialog;
    
    try {
      await api.put(`/matches/${request.match.id}/requests/${request.player.id}`, { status });
      showToast('success', `Request ${status.toLowerCase()} successfully.`);
      // Refresh list
      fetchData();
    } catch (error) {
      showToast('error', error.response?.data?.message || 'Failed to process request.');
    } finally {
      setActionLoading(false);
      setConfirmDialog(null);
    }
  };

  const renderSkeletons = () => (
    <div className="grid gap-6 sm:grid-cols-2">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="animate-pulse rounded-xl border border-gray-800 bg-plyx-black-lighter p-6 h-48"></div>
      ))}
    </div>
  );

  const renderEmptyState = (message, icon) => (
    <div className="flex flex-col items-center justify-center p-12 text-center border border-gray-800 rounded-xl bg-plyx-black-lighter/50">
      {icon}
      <h3 className="mt-4 text-lg font-medium text-plyx-white">{message}</h3>
    </div>
  );

  const renderMatchCards = (matches, isCreated) => {
    if (matches.length === 0) {
      return renderEmptyState(
        isCreated ? 'You haven\'t hosted any matches yet.' : 'You haven\'t joined any matches yet.',
        <Trophy className="h-12 w-12 text-gray-700" />
      );
    }

    return (
      <div className="grid gap-6 sm:grid-cols-2">
        {matches.map(match => (
          <div key={match.id} className="flex flex-col rounded-xl border border-gray-800 bg-plyx-black-lighter p-6 transition-colors hover:border-plyx-green">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-plyx-white truncate">{match.title}</h3>
              <span className="inline-flex rounded-full bg-plyx-green/10 px-2.5 py-0.5 text-xs font-semibold text-plyx-green uppercase">
                {match.sport.name}
              </span>
            </div>
            
            <div className="space-y-2 text-sm text-gray-400 flex-1">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-plyx-green" />
                <span>{new Date(match.dateTime).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-plyx-green" />
                <span className="truncate">{match.location}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-plyx-green" />
                  <span>{match.acceptedCount} / {match.maxPlayers} Players</span>
                </div>
              </div>
            </div>
            
            <Link 
              to={`/matches/${match.id}`}
              className="mt-6 w-full text-center rounded-md bg-gray-800 py-2 text-sm font-medium text-plyx-white transition-colors hover:bg-plyx-green hover:text-black"
            >
              View Match
            </Link>
          </div>
        ))}
      </div>
    );
  };

  const renderRequestsList = () => {
    if (requests.length === 0) {
      return renderEmptyState('No pending join requests.', <Clock className="h-12 w-12 text-gray-700" />);
    }

    return (
      <div className="space-y-4">
        {requests.map(req => (
          <div key={req.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between rounded-xl border border-gray-800 bg-plyx-black-lighter p-6">
            <div className="mb-4 sm:mb-0">
              <Link to={`/player/${req.player.id}`} className="flex items-center gap-3 mb-2 group">
                <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center text-plyx-green font-bold group-hover:ring-2 group-hover:ring-plyx-green transition-all">
                  {req.player.name?.[0] || 'U'}
                </div>
                <div>
                  <p className="font-bold text-plyx-white group-hover:text-plyx-green transition-colors">{req.player.name}</p>
                  <p className="text-xs text-gray-400">Requested to join</p>
                </div>
              </Link>
              <Link to={`/matches/${req.match.id}`} className="text-sm font-medium text-plyx-green hover:underline">
                {req.match.title}
              </Link>
            </div>
            
            <div className="flex gap-3 w-full sm:w-auto">
              <button
                onClick={() => handleActionClick(req, 'ACCEPTED')}
                disabled={actionLoading}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-md bg-plyx-green/20 px-4 py-2 text-sm font-medium text-plyx-green hover:bg-plyx-green hover:text-black transition-colors disabled:opacity-50"
              >
                <Check className="h-4 w-4" /> Accept
              </button>
              <button
                onClick={() => handleActionClick(req, 'REJECTED')}
                disabled={actionLoading}
                className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-md bg-red-500/20 px-4 py-2 text-sm font-medium text-red-500 hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50"
              >
                <X className="h-4 w-4" /> Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-5xl pb-12 relative">
      {/* Toast Notification */}
      {toast.text && (
        <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 shadow-xl transition-all ${toast.type === 'success' ? 'bg-plyx-green text-black' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium text-sm">{toast.text}</span>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-800 bg-plyx-black p-6 shadow-2xl">
            <h3 className="text-xl font-bold text-plyx-white mb-2">Confirm Action</h3>
            <p className="text-gray-400 mb-6">
              Are you sure you want to {confirmDialog.status.toLowerCase()} 
              <span className="text-white font-medium"> {confirmDialog.request.player.name}</span>'s request to join 
              <span className="text-white font-medium"> {confirmDialog.request.match.title}</span>?
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setConfirmDialog(null)}
                disabled={actionLoading}
                className="flex-1 rounded-md border border-gray-700 bg-transparent py-2 text-sm font-medium text-gray-300 hover:bg-gray-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmAction}
                disabled={actionLoading}
                className={`flex-1 flex items-center justify-center rounded-md py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                  confirmDialog.status === 'ACCEPTED' ? 'bg-plyx-green text-black hover:bg-plyx-green-hover' : 'bg-red-500 text-white hover:bg-red-600'
                }`}
              >
                {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-plyx-white flex items-center gap-3">
          <Trophy className="h-8 w-8 text-plyx-green" />
          My Matches
        </h1>
        <p className="mt-2 text-gray-400">Manage the matches you host and participate in.</p>
      </header>

      {/* Tabs */}
      <div className="mb-8 border-b border-gray-800">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'created', label: 'Hosted by Me' },
            { id: 'joined', label: 'Joined Matches' },
            { id: 'requests', label: 'Pending Requests' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap border-b-2 py-4 px-1 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-plyx-green text-plyx-green'
                  : 'border-transparent text-gray-400 hover:border-gray-700 hover:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {isLoading ? (
          renderSkeletons()
        ) : (
          <>
            {activeTab === 'created' && renderMatchCards(createdMatches, true)}
            {activeTab === 'joined' && renderMatchCards(joinedMatches, false)}
            {activeTab === 'requests' && renderRequestsList()}
          </>
        )}
      </div>
    </div>
  );
};

export default MyMatches;
