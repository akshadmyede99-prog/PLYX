import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { CheckCircle2, AlertCircle, Loader2, Save, Trophy, Activity, ArrowLeft } from 'lucide-react';
import clsx from 'clsx';

const SKILL_LEVELS = [
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
  { value: 'PROFESSIONAL', label: 'Professional' }
];

const SportsSelection = () => {
  const navigate = useNavigate();
  const [allSports, setAllSports] = useState([]);
  
  // Format: { [sportId]: { sportId, skillLevel } }
  const [selections, setSelections] = useState({});
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState({ type: '', text: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sportsRes, mySportsRes] = await Promise.all([
          api.get('/sports'),
          api.get('/sports/me')
        ]);
        
        setAllSports(sportsRes.data.data.sports);
        
        // Pre-fill user's existing selections
        const mySports = mySportsRes.data.data.sports;
        const initialSelections = {};
        mySports.forEach(us => {
          initialSelections[us.sportId] = {
            sportId: us.sportId,
            skillLevel: us.skillLevel
          };
        });
        setSelections(initialSelections);
      } catch (err) {
        setError('Failed to load sports data. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchData();
  }, []);

  const showToast = (type, text) => {
    setToast({ type, text });
    setTimeout(() => setToast({ type: '', text: '' }), 4000);
  };

  const toggleSport = (sportId) => {
    setSelections(prev => {
      const newSelections = { ...prev };
      if (newSelections[sportId]) {
        // Deselect
        delete newSelections[sportId];
      } else {
        // Select with default skill level
        newSelections[sportId] = { sportId, skillLevel: 'BEGINNER' };
      }
      return newSelections;
    });
  };

  const changeSkillLevel = (sportId, skillLevel) => {
    setSelections(prev => ({
      ...prev,
      [sportId]: { ...prev[sportId], skillLevel }
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError('');
    
    const payload = {
      selections: Object.values(selections)
    };
    
    try {
      await api.put('/sports/me', payload);
      showToast('success', 'Sports saved successfully!');
      setTimeout(() => navigate('/profile'), 1000);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save sports.');
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl p-4">
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="animate-pulse rounded-xl border border-gray-800 bg-plyx-black-lighter h-32"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl pb-12 relative px-4 sm:px-0">
      {/* Toast Notification */}
      {toast.text && (
        <div className={`fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg px-4 py-3 shadow-xl transition-all ${toast.type === 'success' ? 'bg-plyx-green text-black' : 'bg-red-500 text-white'}`}>
          {toast.type === 'success' ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
          <span className="font-medium text-sm">{toast.text}</span>
        </div>
      )}

      <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button 
            onClick={() => navigate('/profile')}
            className="flex items-center gap-2 text-sm font-medium text-gray-400 hover:text-plyx-green mb-4 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Profile
          </button>
          <h1 className="text-3xl font-bold text-plyx-white flex items-center gap-3">
            <Activity className="h-8 w-8 text-plyx-green" />
            My Sports
          </h1>
          <p className="mt-2 text-gray-400">Select the sports you play and set your skill level for each.</p>
        </div>
        
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center justify-center gap-2 rounded-md bg-plyx-green px-6 py-2.5 text-sm font-bold text-black transition-colors hover:bg-plyx-green-hover disabled:opacity-50 w-full sm:w-auto"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isSaving ? 'Saving...' : 'Save Changes'}
        </button>
      </header>

      {error && (
        <div className="mb-8 rounded-md bg-red-500/10 p-4 border border-red-500/50 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
          <p className="text-sm font-medium text-red-500">{error}</p>
        </div>
      )}

      {allSports.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-gray-800 rounded-xl bg-plyx-black-lighter/50">
          <Trophy className="h-12 w-12 text-gray-700" />
          <h3 className="mt-4 text-lg font-medium text-plyx-white">No sports available</h3>
          <p className="text-gray-400 mt-2">The administrator hasn't added any sports to the platform yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {allSports.map(sport => {
            const isSelected = !!selections[sport.id];
            return (
              <div 
                key={sport.id} 
                className={clsx(
                  "relative flex flex-col rounded-xl border p-5 transition-all cursor-pointer hover:border-plyx-green/50",
                  isSelected ? "border-plyx-green bg-plyx-green/5" : "border-gray-800 bg-plyx-black-lighter"
                )}
                onClick={() => !isSelected && toggleSport(sport.id)}
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-plyx-white">{sport.name}</h3>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSport(sport.id);
                    }}
                    className={clsx(
                      "flex h-6 w-6 items-center justify-center rounded-full border transition-colors",
                      isSelected ? "border-plyx-green bg-plyx-green text-black" : "border-gray-600 bg-transparent"
                    )}
                  >
                    {isSelected && <CheckCircle2 className="h-4 w-4" />}
                  </button>
                </div>

                {isSelected ? (
                  <div className="mt-auto pt-2 border-t border-gray-800" onClick={e => e.stopPropagation()}>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Your Skill Level</label>
                    <select
                      value={selections[sport.id].skillLevel}
                      onChange={(e) => changeSkillLevel(sport.id, e.target.value)}
                      className="w-full rounded-md border border-gray-700 bg-plyx-black px-3 py-1.5 text-sm font-medium text-plyx-white focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green"
                    >
                      {SKILL_LEVELS.map(level => (
                        <option key={level.value} value={level.value}>
                          {level.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="mt-auto pt-2 text-sm text-gray-500">
                    Click to select this sport
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SportsSelection;
