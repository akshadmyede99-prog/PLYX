import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import { Loader2, CheckCircle2, AlertCircle, Save, Plus } from 'lucide-react';

const Profile = () => {
  const { user } = useAuth();
  
  // Profile State
  const [profile, setProfile] = useState({ name: '', bio: '', location: '', latitude: null, longitude: null });
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });

  // Sports State
  const [userSports, setUserSports] = useState([]);
  const [availableSports, setAvailableSports] = useState([]);
  const [isSportsLoading, setIsSportsLoading] = useState(true);
  const [selectedSportId, setSelectedSportId] = useState('');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState('BEGINNER');
  const [isAddingSport, setIsAddingSport] = useState(false);
  const [sportMsg, setSportMsg] = useState({ type: '', text: '' });

  const skillLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'];

  useEffect(() => {
    fetchProfile();
    fetchSportsData();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get('/profiles/me');
      if (response.data.status === 'success') {
        const { name, bio, location, latitude, longitude } = response.data.data.profile;
        setProfile({ name: name || '', bio: bio || '', location: location || '', latitude: latitude || null, longitude: longitude || null });
      }
    } catch (error) {
      setProfileMsg({ type: 'error', text: 'Failed to load profile data.' });
    } finally {
      setIsProfileLoading(false);
    }
  };

  const fetchSportsData = async () => {
    try {
      const [userSportsRes, allSportsRes] = await Promise.all([
        api.get('/sports/me'),
        api.get('/sports')
      ]);
      
      if (userSportsRes.data.status === 'success') {
        setUserSports(userSportsRes.data.data.sports);
      }
      if (allSportsRes.data.status === 'success') {
        setAvailableSports(allSportsRes.data.data.sports);
      }
    } catch (error) {
      setSportMsg({ type: 'error', text: 'Failed to load sports data.' });
    } finally {
      setIsSportsLoading(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setIsSavingProfile(true);

    try {
      await api.put('/profiles/me', profile);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setProfileMsg({ type: '', text: '' }), 3000);
    } catch (error) {
      setProfileMsg({
        type: 'error',
        text: error.response?.data?.message || 'Failed to update profile.'
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setProfileMsg({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    
    // Optional: show a loading state here if desired
    setProfileMsg({ type: 'success', text: 'Requesting GPS permissions...' });
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setProfile((prev) => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          location: '' // clear out any old manual location string if we want
        }));
        setProfileMsg({ type: 'success', text: 'Location coordinates acquired! Remember to Save.' });
        setTimeout(() => setProfileMsg({ type: '', text: '' }), 4000);
      },
      (error) => {
        setProfileMsg({ type: 'error', text: 'Failed to access location. Please allow permissions.' });
        setTimeout(() => setProfileMsg({ type: '', text: '' }), 4000);
      }
    );
  };

  const handleAddSport = async (e) => {
    e.preventDefault();
    if (!selectedSportId) return;

    setSportMsg({ type: '', text: '' });
    setIsAddingSport(true);

    try {
      await api.post('/sports/me', {
        sports: [
          {
            sportId: selectedSportId,
            skillLevel: selectedSkillLevel
          }
        ]
      });
      setSportMsg({ type: 'success', text: 'Sport added successfully!' });
      setTimeout(() => setSportMsg({ type: '', text: '' }), 3000);
      
      // Refresh user sports
      await fetchSportsData();
      
      // Reset form
      setSelectedSportId('');
      setSelectedSkillLevel('BEGINNER');
    } catch (error) {
      setSportMsg({
        type: 'error',
        text: error.response?.data?.message || 'Failed to add sport.'
      });
    } finally {
      setIsAddingSport(false);
    }
  };

  // Filter out sports the user already has
  const availableToAdd = availableSports.filter(
    (sport) => !userSports.some((us) => us.sportId === sport.id)
  );

  if (isProfileLoading || isSportsLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-plyx-green" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold text-plyx-white">Your Profile</h1>
        <p className="mt-2 text-gray-400">Manage your personal information and sports preferences.</p>
      </header>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Profile Information Section */}
        <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md">
          <h2 className="mb-6 text-xl font-semibold text-plyx-white">Personal Information</h2>
          
          {profileMsg.text && (
            <div className={`mb-6 flex items-center gap-2 rounded-md p-4 text-sm border ${
              profileMsg.type === 'success' 
                ? 'bg-plyx-green/10 text-plyx-green border-plyx-green/20' 
                : 'bg-red-500/10 text-red-500 border-red-500/20'
            }`}>
              {profileMsg.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
              <p>{profileMsg.text}</p>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-300">Email Address (Read-only)</label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black/50 px-4 py-2.5 text-gray-500 opacity-70"
              />
            </div>
            
            <div>
              <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-300">Full Name</label>
              <input
                id="name"
                type="text"
                required
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-300">Location Settings (GPS)</label>
              <div className="flex items-center justify-between rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5">
                <span className="text-gray-400 text-sm">
                  {profile.latitude && profile.longitude 
                    ? `GPS: ${profile.latitude.toFixed(4)}, ${profile.longitude.toFixed(4)}`
                    : 'No location set'}
                </span>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  className="text-sm font-medium text-plyx-green hover:text-plyx-green-hover transition-colors"
                >
                  Fetch Location
                </button>
              </div>
              <p className="mt-1 text-xs text-gray-500">We use your exact coordinates to find matches near you.</p>
            </div>

            <div>
              <label htmlFor="bio" className="mb-1 block text-sm font-medium text-gray-300">Bio</label>
              <textarea
                id="bio"
                rows={4}
                value={profile.bio}
                onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                className="w-full resize-none rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
                placeholder="Tell other players a bit about yourself..."
              />
            </div>

            <button
              type="submit"
              disabled={isSavingProfile}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-plyx-green px-4 py-3 text-sm font-medium text-white hover:bg-plyx-green-hover focus:outline-none focus:ring-2 focus:ring-plyx-green focus:ring-offset-2 focus:ring-offset-plyx-black disabled:opacity-70 transition-all"
            >
              {isSavingProfile ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              Save Changes
            </button>
          </form>
        </div>

        {/* Sports Section */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-plyx-white">My Sports</h2>
              <Link 
                to="/sports-selection"
                className="rounded-md bg-gray-800 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:bg-plyx-green hover:text-black"
              >
                Edit Sports
              </Link>
            </div>

            <div className="flex flex-wrap gap-3">
              {userSports.length === 0 ? (
                <p className="text-sm text-gray-400">You haven't added any sports yet.</p>
              ) : (
                <div className="space-y-3 w-full">
                  {userSports.map((us) => (
                    <div key={us.id} className="flex items-center justify-between rounded-lg border border-gray-800 bg-plyx-black p-4">
                      <span className="font-medium text-plyx-white">{us.name}</span>
                      <span className="rounded-full bg-gray-800 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-plyx-green">
                        {us.skillLevel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md">
            <h2 className="mb-4 text-xl font-semibold text-plyx-white">Add a Sport</h2>
            
            {sportMsg.text && (
              <div className={`mb-4 flex items-center gap-2 rounded-md p-4 text-sm border ${
                sportMsg.type === 'success' 
                  ? 'bg-plyx-green/10 text-plyx-green border-plyx-green/20' 
                  : 'bg-red-500/10 text-red-500 border-red-500/20'
              }`}>
                {sportMsg.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                <p>{sportMsg.text}</p>
              </div>
            )}

            {availableToAdd.length === 0 ? (
              <p className="text-sm text-gray-400">You have added all available sports!</p>
            ) : (
              <form onSubmit={handleAddSport} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-300">Select Sport</label>
                  <select
                    required
                    value={selectedSportId}
                    onChange={(e) => setSelectedSportId(e.target.value)}
                    className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
                  >
                    <option value="" disabled>Choose a sport...</option>
                    {availableToAdd.map(sport => (
                      <option key={sport.id} value={sport.id}>{sport.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-300">Skill Level</label>
                  <select
                    required
                    value={selectedSkillLevel}
                    onChange={(e) => setSelectedSkillLevel(e.target.value)}
                    className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
                  >
                    {skillLevels.map(level => (
                      <option key={level} value={level}>{level.replace('_', ' ')}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isAddingSport || !selectedSportId}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-800 px-4 py-3 text-sm font-medium text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-plyx-green focus:ring-offset-2 focus:ring-offset-plyx-black disabled:opacity-50 transition-all"
                >
                  {isAddingSport ? <Loader2 className="h-5 w-5 animate-spin" /> : <Plus className="h-5 w-5" />}
                  Add Sport
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
