import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../contexts/AuthContext';
import { AlertCircle, MapPin, Calendar, Users, Trophy, ArrowLeft, Check, X, MessageSquare } from 'lucide-react';
import MatchChat from '../components/chat/MatchChat';
import RatePlayers from '../components/matches/RatePlayers';

const MatchDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [match, setMatch] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState({ type: '', text: '' });

  const fetchMatchDetails = async () => {
    try {
      const response = await api.get(`/matches/${id}`);
      if (response.data.status === 'success') {
        setMatch(response.data.data.match);
      }
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to load match details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMatchDetails();
  }, [id, fetchMatchDetails]);

  const handleJoin = async () => {
    setActionLoading(true);
    setActionMsg({ type: '', text: '' });
    try {
      await api.post(`/matches/${id}/join`);
      setActionMsg({ type: 'success', text: 'Join request sent! Waiting for organizer approval.' });
      fetchMatchDetails(); // refresh
    } catch (error) {
      setActionMsg({ type: 'error', text: error.response?.data?.message || 'Failed to join match.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    setActionLoading(true);
    setActionMsg({ type: '', text: '' });
    try {
      await api.post(`/matches/${id}/leave`);
      setActionMsg({ type: 'success', text: 'You have left the match.' });
      fetchMatchDetails(); // refresh
    } catch (error) {
      setActionMsg({ type: 'error', text: error.response?.data?.message || 'Failed to leave match.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleRespondRequest = async (userId, status) => {
    setActionLoading(true);
    setActionMsg({ type: '', text: '' });
    try {
      await api.put(`/matches/${id}/requests/${userId}`, { status });
      setActionMsg({ type: 'success', text: `Player ${status.toLowerCase()}.` });
      fetchMatchDetails(); // refresh
    } catch (error) {
      setActionMsg({ type: 'error', text: error.response?.data?.message || 'Action failed.' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCompleteMatch = async () => {
    setActionLoading(true);
    setActionMsg({ type: '', text: '' });
    try {
      await api.put(`/matches/${id}/complete`);
      setActionMsg({ type: 'success', text: 'Match marked as COMPLETED.' });
      fetchMatchDetails(); // refresh
    } catch (error) {
      setActionMsg({ type: 'error', text: error.response?.data?.message || 'Failed to complete match.' });
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-8 animate-pulse">
        <div className="flex items-center space-x-4 mb-8">
          <div className="h-10 w-24 bg-gray-800 rounded-lg"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter p-8">
              <div className="h-8 w-1/4 bg-gray-800 rounded-full mb-6"></div>
              <div className="h-12 w-3/4 bg-gray-800 rounded mb-8"></div>
              <div className="flex flex-wrap gap-6 text-sm">
                <div className="h-6 w-32 bg-gray-800 rounded"></div>
                <div className="h-6 w-32 bg-gray-800 rounded"></div>
                <div className="h-6 w-32 bg-gray-800 rounded"></div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="h-8 w-1/3 bg-gray-800 rounded mb-4"></div>
              <div className="h-4 w-full bg-gray-800 rounded"></div>
              <div className="h-4 w-full bg-gray-800 rounded"></div>
              <div className="h-4 w-2/3 bg-gray-800 rounded"></div>
            </div>
          </div>
          <div className="space-y-6">
            <div className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-6">
              <div className="h-8 w-1/2 bg-gray-800 rounded mb-6"></div>
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 bg-gray-800 rounded-full"></div>
                <div className="h-6 w-1/2 bg-gray-800 rounded"></div>
              </div>
            </div>
            <div className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-6">
              <div className="h-8 w-1/2 bg-gray-800 rounded mb-6"></div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-gray-800 rounded-full"></div>
                    <div className="h-5 w-2/3 bg-gray-800 rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !match) {
    return (
      <div className="mx-auto max-w-3xl pb-12">
        <button onClick={() => navigate(-1)} className="mb-6 flex items-center text-sm text-gray-400 hover:text-plyx-green transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </button>
        <div className="flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 p-4 text-red-500">
          <AlertCircle className="h-5 w-5" />
          <p>{errorMsg || 'Match not found.'}</p>
        </div>
      </div>
    );
  }

  const isOrganizer = user?.id === match.organizerId;
  const userParticipation = match.participations?.find(p => p.userId === user?.id);
  const acceptedPlayers = match.participations?.filter(p => p.status === 'ACCEPTED') || [];
  const pendingPlayers = match.participations?.filter(p => p.status === 'PENDING') || [];
  
  const isFull = acceptedPlayers.length >= match.maxPlayers;
  const matchDate = new Date(match.dateTime);

  // For ratings
  const allPlayersForRating = [
    match.organizer, // Already has id, email, profile
    ...acceptedPlayers.map(p => p.user) // has id, email, profile
  ];

  return (
    <div className="mx-auto max-w-4xl pb-12">
      <button onClick={() => navigate(-1)} className="mb-6 flex items-center text-sm text-gray-400 hover:text-plyx-green transition-colors">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </button>

      {actionMsg.text && (
        <div className={`mb-6 p-4 rounded-md border ${actionMsg.type === 'success' ? 'bg-plyx-green/10 border-plyx-green/20 text-plyx-green' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
          {actionMsg.text}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-3">
        {/* Main Details (Left Col) */}
        <div className="md:col-span-2 space-y-6">
          <div className="rounded-2xl border border-plyx-black-lighter bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md sm:p-8">
            <div className="mb-4 inline-block rounded-full bg-plyx-green/10 px-3 py-1 text-xs font-semibold tracking-wide text-plyx-green uppercase">
              {match.sport.name}
            </div>
            
            <h1 className="text-3xl font-bold text-plyx-white md:text-4xl">{match.title}</h1>
            
            <div className="mt-6 flex flex-wrap gap-4 text-sm text-gray-300">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-plyx-green" />
                <span>{matchDate.toLocaleDateString()} at {matchDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-plyx-green" />
                <span>{match.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-plyx-green" />
                <span>{match.requiredSkillLevel.replace('_', ' ')}</span>
              </div>
              <div className="flex items-center gap-2 ml-auto font-bold">
                <span className={match.status === 'COMPLETED' ? 'text-plyx-green' : match.status === 'CANCELLED' ? 'text-red-500' : 'text-yellow-400'}>
                  {match.status}
                </span>
              </div>
            </div>

            {match.description && (
              <div className="mt-8 border-t border-gray-800 pt-6">
                <h3 className="text-lg font-semibold text-plyx-white mb-2">Description</h3>
                <p className="text-gray-400 leading-relaxed">{match.description}</p>
              </div>
            )}

            {/* Chat Section */}
            {(isOrganizer || userParticipation?.status === 'ACCEPTED') && (
              <div className="mt-8 border-t border-gray-800 pt-6">
                <div className="mb-4 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-plyx-green" />
                  <h3 className="text-lg font-semibold text-plyx-white">Match Chat</h3>
                </div>
                <MatchChat matchId={match.id} />
              </div>
            )}

            {/* Ratings Section */}
            {match.status === 'COMPLETED' && (isOrganizer || userParticipation?.status === 'ACCEPTED') && (
              <div className="mt-8 border-t border-gray-800 pt-6">
                <RatePlayers 
                  matchId={match.id}
                  currentUserId={user?.id}
                  players={allPlayersForRating}
                />
              </div>
            )}
          </div>

          {/* Organizer View: Pending Requests */}
          {isOrganizer && pendingPlayers.length > 0 && (
            <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-6 shadow-xl">
              <h3 className="text-lg font-semibold text-yellow-500 mb-4">Pending Join Requests ({pendingPlayers.length})</h3>
              <div className="space-y-4">
                {pendingPlayers.map(player => (
                  <div key={player.id} className="flex items-center justify-between rounded-lg bg-plyx-black p-4 border border-plyx-black-lighter">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-gray-800 flex items-center justify-center text-plyx-green font-bold">
                        {player.user.profile?.name?.[0] || 'U'}
                      </div>
                      <div>
                        <p className="font-medium text-plyx-white">{player.user.profile?.name || 'Unknown Player'}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleRespondRequest(player.userId, 'ACCEPTED')}
                        disabled={actionLoading || isFull}
                        className="p-2 rounded-md bg-plyx-green/20 text-plyx-green hover:bg-plyx-green hover:text-white transition-colors disabled:opacity-50"
                        title="Accept"
                      >
                        <Check className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleRespondRequest(player.userId, 'REJECTED')}
                        disabled={actionLoading}
                        className="p-2 rounded-md bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-colors disabled:opacity-50"
                        title="Reject"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar (Right Col) */}
        <div className="space-y-6">
          {/* Action Card */}
          <div className="rounded-2xl border border-plyx-black-lighter bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md">
            <h3 className="text-lg font-semibold text-plyx-white mb-2">Organizer</h3>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-10 w-10 rounded-full bg-gray-800 flex items-center justify-center text-plyx-green font-bold">
                {match.organizer.profile?.name?.[0] || 'O'}
              </div>
              <p className="text-gray-300 font-medium">{match.organizer.profile?.name || match.organizer.email}</p>
            </div>

            <div className="mb-6">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">Players</span>
                <span className="text-plyx-white font-medium">{acceptedPlayers.length} / {match.maxPlayers}</span>
              </div>
              <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-plyx-green" 
                  style={{ width: `${(acceptedPlayers.length / match.maxPlayers) * 100}%` }}
                />
              </div>
            </div>

            {!isOrganizer && (
              <div className="mt-6">
                {!userParticipation && (
                  <button
                    onClick={handleJoin}
                    disabled={actionLoading || isFull}
                    className="w-full rounded-lg bg-plyx-green px-4 py-3 text-sm font-bold text-black hover:bg-plyx-green-hover transition-colors disabled:opacity-50"
                  >
                    {isFull ? 'Match Full' : 'Request to Join'}
                  </button>
                )}
                
                {userParticipation?.status === 'PENDING' && (
                  <button disabled className="w-full rounded-lg bg-yellow-500/20 border border-yellow-500/50 px-4 py-3 text-sm font-bold text-yellow-500">
                    Request Pending
                  </button>
                )}
                
                {userParticipation?.status === 'ACCEPTED' && (
                  <button
                    onClick={handleLeave}
                    disabled={actionLoading}
                    className="w-full rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm font-bold text-red-500 hover:bg-red-500/20 transition-colors"
                  >
                    Leave Match
                  </button>
                )}
                
                {userParticipation?.status === 'REJECTED' && (
                  <button disabled className="w-full rounded-lg bg-gray-800 px-4 py-3 text-sm font-bold text-gray-500">
                    Request Declined
                  </button>
                )}
              </div>
            )}
            
            {isOrganizer && (
              <div className="mt-6 space-y-3">
                <div className="p-3 bg-plyx-green/10 border border-plyx-green/20 rounded-lg text-sm text-plyx-green text-center">
                  You are hosting this match
                </div>
                {match.status === 'UPCOMING' && (
                  <button
                    onClick={handleCompleteMatch}
                    disabled={actionLoading}
                    className="w-full rounded-lg bg-plyx-white px-4 py-3 text-sm font-bold text-black hover:bg-gray-200 transition-colors disabled:opacity-50"
                  >
                    Mark as Completed
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Player List */}
          <div className="rounded-2xl border border-plyx-black-lighter bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md">
            <h3 className="text-lg font-semibold text-plyx-white mb-4 flex items-center gap-2">
              <Users className="h-5 w-5 text-plyx-green" />
              Roster
            </h3>
            
            <div className="space-y-4">
              {acceptedPlayers.map(player => (
                <div key={player.id} className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center text-xs text-plyx-green font-bold">
                    {player.user.profile?.name?.[0] || 'U'}
                  </div>
                  <span className="text-sm text-gray-300">
                    {player.user.profile?.name || 'Unknown'}
                    {player.userId === match.organizerId && <span className="ml-2 text-xs text-plyx-green">(Host)</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MatchDetails;
