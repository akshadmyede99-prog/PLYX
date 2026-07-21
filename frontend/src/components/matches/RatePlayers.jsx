import React, { useState } from 'react';
import { Star, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../../api/axios';

const RatePlayers = ({ matchId, currentUserId, players, onRatingSubmitted }) => {
  // players should be a list of eligible users to rate (e.g. accepted participants + organizer)
  // excluding the current user.
  
  const [ratings, setRatings] = useState({});
  const [loading, setLoading] = useState({});
  const [success, setSuccess] = useState({});
  const [errors, setErrors] = useState({});

  const handleScoreChange = (playerId, field, value) => {
    setRatings(prev => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        [field]: value
      }
    }));
  };

  const handleCommentChange = (playerId, value) => {
    setRatings(prev => ({
      ...prev,
      [playerId]: {
        ...prev[playerId],
        comment: value
      }
    }));
  };

  const submitRating = async (playerId) => {
    const playerRating = ratings[playerId];
    
    if (!playerRating?.skillScore || !playerRating?.sportsmanshipScore) {
      setErrors(prev => ({ ...prev, [playerId]: 'Please provide both Skill and Sportsmanship scores.' }));
      return;
    }

    setLoading(prev => ({ ...prev, [playerId]: true }));
    setErrors(prev => ({ ...prev, [playerId]: null }));

    try {
      await api.post('/ratings', {
        matchId,
        revieweeId: playerId,
        skillScore: playerRating.skillScore,
        sportsmanshipScore: playerRating.sportsmanshipScore,
        comment: playerRating.comment || ''
      });

      setSuccess(prev => ({ ...prev, [playerId]: true }));
      if (onRatingSubmitted) {
        onRatingSubmitted(playerId);
      }
    } catch (err) {
      setErrors(prev => ({ 
        ...prev, 
        [playerId]: err.response?.data?.message || 'Failed to submit rating.' 
      }));
    } finally {
      setLoading(prev => ({ ...prev, [playerId]: false }));
    }
  };

  // Filter out the current user and any already successfully rated users 
  // (though the parent component might also handle filtering)
  const eligiblePlayers = players.filter(p => p.id !== currentUserId && !success[p.id]);

  if (eligiblePlayers.length === 0) {
    return (
      <div className="rounded-xl border border-plyx-green/20 bg-plyx-green/10 p-6 text-center text-plyx-green">
        <CheckCircle2 className="mx-auto h-8 w-8 mb-2" />
        <p className="font-medium">You have rated all players for this match!</p>
      </div>
    );
  }

  const renderStars = (playerId, field) => {
    const currentScore = ratings[playerId]?.[field] || 0;
    
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => handleScoreChange(playerId, field, star)}
            className="focus:outline-none transition-transform hover:scale-110"
            aria-label={`Rate ${star} out of 5 stars`}
          >
            <Star
              className={`h-6 w-6 ${
                star <= currentScore ? 'fill-yellow-400 text-yellow-400' : 'text-gray-600'
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-bold text-plyx-white">Rate Players</h3>
      <p className="text-sm text-gray-400 mb-4">
        The match is complete! Please rate the skill and sportsmanship of the other players.
      </p>

      <div className="grid gap-6">
        {eligiblePlayers.map(player => (
          <div key={player.id} className="rounded-xl border border-gray-800 bg-gray-900/50 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-gray-700 flex items-center justify-center text-plyx-green font-bold overflow-hidden">
                {player.profile?.avatarUrl ? (
                  <img src={player.profile.avatarUrl} alt={player.profile.name} className="h-full w-full object-cover" />
                ) : (
                  player.profile?.name?.[0] || 'U'
                )}
              </div>
              <h4 className="font-semibold text-plyx-white">{player.profile?.name || 'Unknown Player'}</h4>
            </div>

            {errors[player.id] && (
              <div className="mb-4 flex items-center gap-2 rounded bg-red-500/10 p-3 text-sm text-red-500">
                <AlertCircle className="h-4 w-4" />
                <span>{errors[player.id]}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Skill</label>
                {renderStars(player.id, 'skillScore')}
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Sportsmanship</label>
                {renderStars(player.id, 'sportsmanshipScore')}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Comment (Optional)</label>
                <textarea
                  value={ratings[player.id]?.comment || ''}
                  onChange={(e) => handleCommentChange(player.id, e.target.value)}
                  placeholder="How was it playing with them?"
                  className="w-full rounded-lg border border-gray-700 bg-gray-800 px-3 py-2 text-sm text-plyx-white placeholder-gray-500 focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green resize-none h-20"
                />
              </div>

              <button
                onClick={() => submitRating(player.id)}
                disabled={loading[player.id] || !ratings[player.id]?.skillScore || !ratings[player.id]?.sportsmanshipScore}
                className="w-full flex justify-center items-center rounded-lg bg-plyx-green py-2.5 text-sm font-bold text-black transition-colors hover:bg-plyx-green/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading[player.id] ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  'Submit Rating'
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RatePlayers;
