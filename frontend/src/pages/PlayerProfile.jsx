import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { MapPin, User, ArrowLeft, Loader2, Star, MessageSquare } from 'lucide-react';

const PlayerProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ratingsData, setRatingsData] = useState(null);

  useEffect(() => {
    const fetchProfileAndRatings = async () => {
      try {
        const [profileRes, ratingsRes] = await Promise.all([
          api.get(`/profiles/${id}`),
          api.get(`/ratings/user/${id}`).catch(() => ({ data: { data: { stats: null, ratings: [] } } }))
        ]);
        
        setProfile(profileRes.data.data.profile);
        if (ratingsRes?.data?.data) {
          setRatingsData(ratingsRes.data.data);
        }
      } catch (err) {
        setError('Player not found or failed to load profile.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchProfileAndRatings();
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 animate-pulse">
        {/* Profile Header Skeleton */}
        <div className="mb-12 flex flex-col items-center sm:flex-row sm:items-start gap-8">
          <div className="h-32 w-32 rounded-full bg-gray-800 border-4 border-gray-900"></div>
          <div className="flex-1 space-y-4 w-full text-center sm:text-left">
            <div className="h-10 w-1/3 bg-gray-800 rounded mx-auto sm:mx-0"></div>
            <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
              <div className="h-6 w-24 bg-gray-800 rounded-full"></div>
              <div className="h-6 w-32 bg-gray-800 rounded-full"></div>
            </div>
          </div>
        </div>

        {/* Stats Grid Skeleton */}
        <div className="mb-12 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-6 text-center">
              <div className="h-8 w-16 bg-gray-800 rounded mx-auto mb-2"></div>
              <div className="h-4 w-24 bg-gray-800 rounded mx-auto"></div>
            </div>
          ))}
        </div>

        {/* Reviews Skeleton */}
        <div className="space-y-6">
          <div className="h-8 w-48 bg-gray-800 rounded mb-6"></div>
          {[...Array(3)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gray-800"></div>
                  <div className="h-5 w-32 bg-gray-800 rounded"></div>
                </div>
                <div className="h-4 w-24 bg-gray-800 rounded"></div>
              </div>
              <div className="h-4 w-full bg-gray-800 rounded mb-2"></div>
              <div className="h-4 w-2/3 bg-gray-800 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-2xl text-center p-12">
        <h2 className="text-xl font-bold text-red-500">{error}</h2>
        <button 
          onClick={() => navigate(-1)}
          className="mt-4 text-plyx-green hover:underline"
        >
          Go Back
        </button>
      </div>
    );
  }

  const renderStars = (score) => {
    const fullStars = Math.floor(score);
    const hasHalfStar = score % 1 >= 0.5;
    const stars = [];

    for (let i = 1; i <= 5; i++) {
      if (i <= fullStars) {
        stars.push(<Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />);
      } else if (i === fullStars + 1 && hasHalfStar) {
        stars.push(
          <div key={i} className="relative h-4 w-4">
            <Star className="absolute h-4 w-4 text-gray-600" />
            <div className="absolute overflow-hidden w-1/2 h-full">
              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
            </div>
          </div>
        );
      } else {
        stars.push(<Star key={i} className="h-4 w-4 text-gray-600" />);
      }
    }
    return <div className="flex gap-0.5">{stars}</div>;
  };

  return (
    <div className="mx-auto max-w-2xl pb-12">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-sm font-medium text-gray-400 hover:text-plyx-green mb-8 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-8">
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
          <div className="h-32 w-32 shrink-0 rounded-full bg-gray-800 border-4 border-plyx-green flex items-center justify-center overflow-hidden">
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.name} className="h-full w-full object-cover" />
            ) : (
              <span className="text-4xl font-bold text-plyx-green">{profile.name?.[0] || 'U'}</span>
            )}
          </div>
          
          <div className="flex-1 text-center sm:text-left">
            <h1 className="text-3xl font-bold text-plyx-white">{profile.name}</h1>
            
            {profile.location && (
              <div className="mt-2 flex items-center justify-center sm:justify-start gap-2 text-gray-400">
                <MapPin className="h-4 w-4 text-plyx-green" />
                <span>{profile.location}</span>
              </div>
            )}

            {ratingsData?.stats && (
              <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-4">
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 mb-1">Skill</span>
                  <div className="flex items-center gap-2">
                    {renderStars(ratingsData.stats.averageSkillScore)}
                    <span className="text-sm font-bold text-plyx-white">{ratingsData.stats.averageSkillScore || '-'}</span>
                  </div>
                </div>
                <div className="h-8 w-px bg-gray-700 hidden sm:block"></div>
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 mb-1">Sportsmanship</span>
                  <div className="flex items-center gap-2">
                    {renderStars(ratingsData.stats.averageSportsmanshipScore)}
                    <span className="text-sm font-bold text-plyx-white">{ratingsData.stats.averageSportsmanshipScore || '-'}</span>
                  </div>
                </div>
                <div className="h-8 w-px bg-gray-700 hidden sm:block"></div>
                <div className="flex flex-col">
                  <span className="text-xs text-gray-400 mb-1">Reviews</span>
                  <span className="text-sm font-bold text-plyx-white">{ratingsData.stats.totalReviews}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-gray-800 pt-8">
          <h2 className="flex items-center gap-2 text-lg font-bold text-plyx-white mb-4">
            <User className="h-5 w-5 text-plyx-green" />
            About Player
          </h2>
          <div className="rounded-lg bg-plyx-black p-4 text-gray-300 min-h-[100px]">
            {profile.bio ? (
              <p className="whitespace-pre-wrap">{profile.bio}</p>
            ) : (
              <p className="text-gray-500 italic">This player hasn't added a bio yet.</p>
            )}
          </div>
        </div>

        {/* Reviews Section */}
        {ratingsData?.ratings && (
          <div className="mt-10 border-t border-gray-800 pt-8">
            <h2 className="flex items-center gap-2 text-lg font-bold text-plyx-white mb-6">
              <MessageSquare className="h-5 w-5 text-plyx-green" />
              Recent Reviews ({ratingsData.stats.totalReviews})
            </h2>
            
            {ratingsData.ratings.length === 0 ? (
              <div className="rounded-lg bg-plyx-black p-6 text-center text-gray-500 italic">
                No reviews yet. Play a match with them to leave the first review!
              </div>
            ) : (
              <div className="space-y-4">
                {ratingsData.ratings.map(rating => (
                  <div key={rating.id} className="rounded-lg bg-plyx-black p-5 border border-gray-800">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gray-700 overflow-hidden">
                          {rating.reviewer.profile?.avatarUrl ? (
                            <img src={rating.reviewer.profile.avatarUrl} alt="Reviewer" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-xs font-bold text-plyx-green">
                              {rating.reviewer.profile?.name?.[0] || 'U'}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-plyx-white">{rating.reviewer.profile?.name || 'Unknown'}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(rating.createdAt).toLocaleDateString()} • {rating.match?.sport?.name || 'Match'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end gap-1">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-400">Skill</span>
                          {renderStars(rating.skillScore)}
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-gray-400">Sportsmanship</span>
                          {renderStars(rating.sportsmanshipScore)}
                        </div>
                      </div>
                    </div>
                    
                    {rating.comment && (
                      <p className="text-sm text-gray-300 bg-gray-900/50 p-3 rounded-md border border-gray-800/50">
                        "{rating.comment}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayerProfile;
