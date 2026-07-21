import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { Loader2, AlertCircle, MapPin, CalendarPlus } from 'lucide-react';

const CreateMatch = () => {
  const navigate = useNavigate();
  const [sports, setSports] = useState([]);
  const [isLoadingSports, setIsLoadingSports] = useState(true);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [formData, setFormData] = useState({
    title: '',
    sportId: '',
    dateTime: '',
    maxPlayers: 2,
    requiredSkillLevel: 'BEGINNER',
    visibility: 'PUBLIC',
    description: '',
    latitude: null,
    longitude: null,
    location: 'GPS Coordinates' // Required by backend, hardcoded since we use GPS
  });

  const skillLevels = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'];
  const visibilityOptions = ['PUBLIC', 'PRIVATE', 'INVITE_ONLY'];

  useEffect(() => {
    const fetchSports = async () => {
      try {
        const response = await api.get('/sports');
        if (response.data.status === 'success') {
          setSports(response.data.data.sports);
        }
      } catch (error) {
        setErrorMsg('Failed to load sports list.');
      } finally {
        setIsLoadingSports(false);
      }
    };

    fetchSports();
  }, []);



  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser.');
      return;
    }
    
    setErrorMsg('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData((prev) => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }));
      },
      (error) => {
        setErrorMsg('Failed to access location. Please allow GPS permissions.');
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.latitude || !formData.longitude) {
      setErrorMsg('Please fetch your GPS location first.');
      return;
    }

    // Convert dateTime string from input to ISO Date object
    const matchData = {
      ...formData,
      dateTime: new Date(formData.dateTime).toISOString(),
      maxPlayers: parseInt(formData.maxPlayers, 10)
    };

    setIsSubmitting(true);
    try {
      const response = await api.post('/matches', matchData);
      if (response.data.status === 'success') {
        const newMatchId = response.data.data.match.id;
        navigate(`/matches/${newMatchId}`); // Redirect to match details
      }
    } catch (error) {
      setErrorMsg(error.response?.data?.message || 'Failed to create match.');
      setIsSubmitting(false);
    }
  };

  if (isLoadingSports) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-plyx-green" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-plyx-white">Create a Match</h1>
        <p className="mt-2 text-gray-400">Host a game and invite local players to join you.</p>
      </header>

      <div className="rounded-2xl border border-gray-800 bg-plyx-black-lighter/50 p-6 shadow-xl backdrop-blur-md sm:p-8">
        {errorMsg && (
          <div className="mb-6 flex items-center gap-2 rounded-md border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-500">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p>{errorMsg}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="title" className="mb-1 block text-sm font-medium text-gray-300">Match Title</label>
              <input
                id="title"
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
                placeholder="e.g. Sunday Morning Football"
              />
            </div>

            <div>
              <label htmlFor="sportId" className="mb-1 block text-sm font-medium text-gray-300">Sport</label>
              <select
                id="sportId"
                required
                value={formData.sportId}
                onChange={(e) => setFormData({ ...formData, sportId: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
              >
                <option value="" disabled>Select a sport...</option>
                {sports.map((sport) => (
                  <option key={sport.id} value={sport.id}>{sport.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dateTime" className="mb-1 block text-sm font-medium text-gray-300">Date & Time</label>
              <input
                id="dateTime"
                type="datetime-local"
                required
                value={formData.dateTime}
                onChange={(e) => setFormData({ ...formData, dateTime: e.target.value })}
                // Ensure they can't select past dates easily (basic validation)
                min={new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors [color-scheme:dark]"
              />
            </div>

            <div>
              <label htmlFor="maxPlayers" className="mb-1 block text-sm font-medium text-gray-300">Max Players (including you)</label>
              <input
                id="maxPlayers"
                type="number"
                required
                min={2}
                max={100}
                value={formData.maxPlayers}
                onChange={(e) => setFormData({ ...formData, maxPlayers: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
              />
            </div>

            <div>
              <label htmlFor="requiredSkillLevel" className="mb-1 block text-sm font-medium text-gray-300">Required Skill Level</label>
              <select
                id="requiredSkillLevel"
                required
                value={formData.requiredSkillLevel}
                onChange={(e) => setFormData({ ...formData, requiredSkillLevel: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
              >
                {skillLevels.map(level => (
                  <option key={level} value={level}>{level.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <div className="space-y-4 pt-4 border-t border-gray-800">
                <h3 className="text-xl font-bold text-plyx-white flex items-center gap-2">
                  <MapPin className="h-6 w-6 text-plyx-green" />
                  Match Location
                </h3>
                <p className="text-sm text-gray-400">
                  Your match location will be pinned using your current GPS coordinates.
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-gray-700 bg-plyx-black px-4 py-3">
                  <span className="text-gray-400 text-sm">
                    {formData.latitude && formData.longitude 
                      ? `Coordinates: ${formData.latitude.toFixed(5)}, ${formData.longitude.toFixed(5)}`
                      : 'No coordinates fetched yet'}
                  </span>
                  <button
                    type="button"
                    onClick={handleGetLocation}
                    className="flex items-center justify-center gap-2 rounded-md bg-gray-800 px-4 py-2 text-sm font-medium text-plyx-green hover:bg-gray-700 transition-colors"
                  >
                    <MapPin className="h-4 w-4" />
                    Fetch My Location
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-gray-500">You must fetch your GPS coordinates so local players can find your match.</p>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="visibility" className="mb-1 block text-sm font-medium text-gray-300">Visibility</label>
              <select
                id="visibility"
                required
                value={formData.visibility}
                onChange={(e) => setFormData({ ...formData, visibility: e.target.value })}
                className="w-full rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
              >
                {visibilityOptions.map(opt => (
                  <option key={opt} value={opt}>{opt.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="description" className="mb-1 block text-sm font-medium text-gray-300">Description (Optional)</label>
              <textarea
                id="description"
                rows={3}
                maxLength={1000}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full resize-none rounded-lg border border-gray-700 bg-plyx-black px-4 py-2.5 text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green transition-colors"
                placeholder="Any special rules or equipment needed?"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !formData.latitude}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-plyx-green px-4 py-4 text-base font-bold text-white hover:bg-plyx-green-hover focus:outline-none focus:ring-2 focus:ring-plyx-green focus:ring-offset-2 focus:ring-offset-plyx-black disabled:opacity-50 transition-all mt-4 shadow-lg shadow-plyx-green/20"
          >
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CalendarPlus className="h-5 w-5" />
            )}
            Publish Match
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateMatch;
