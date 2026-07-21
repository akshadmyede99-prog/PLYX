import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/axios';
import { Calendar, MapPin, Users, Loader2 } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [matches, setMatches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const response = await api.get('/dashboard/upcoming');
        if (response.data.status === 'success') {
          setMatches(response.data.data.matches);
        }
      } catch (err) {
        setError('Failed to load upcoming matches. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchMatches();
  }, []);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-plyx-white">Welcome back, {user?.profile?.name || user?.email}</h1>
        <p className="mt-2 text-gray-400">Here are some upcoming matches you might like.</p>
      </header>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="rounded-xl border border-gray-800 bg-plyx-black-lighter p-6 animate-pulse">
              <div className="h-6 w-3/4 bg-gray-800 rounded mb-4"></div>
              <div className="space-y-3 mb-6">
                <div className="h-4 w-1/2 bg-gray-800 rounded"></div>
                <div className="h-4 w-2/3 bg-gray-800 rounded"></div>
              </div>
              <div className="flex justify-between items-center mt-4">
                <div className="h-4 w-1/4 bg-gray-800 rounded"></div>
                <div className="h-8 w-24 bg-gray-800 rounded-lg"></div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg bg-red-500/10 p-4 text-red-500 border border-red-500/20">
          {error}
        </div>
      ) : matches.length === 0 ? (
        <div className="rounded-lg border border-gray-800 bg-plyx-black-lighter p-8 text-center flex flex-col items-center justify-center">
          <Calendar className="h-12 w-12 text-gray-600 mb-4" />
          <h3 className="text-xl font-semibold text-plyx-white mb-2">No Upcoming Matches</h3>
          <p className="text-gray-400 mb-6">There are no open matches in your area right now.</p>
          <Link to="/create-match" className="bg-plyx-green text-black font-bold py-2 px-6 rounded-lg hover:bg-green-500 transition-colors">
            Host a Match
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((match) => (
            <div
              key={match.id}
              className="group overflow-hidden rounded-xl border border-gray-800 bg-plyx-black-lighter transition-all hover:border-plyx-green hover:shadow-lg hover:shadow-plyx-green/10"
            >
              <div className="p-6">
                <div className="mb-4 flex items-start justify-between">
                  <h3 className="text-xl font-bold text-plyx-white group-hover:text-plyx-green transition-colors">
                    {match.title}
                  </h3>
                  <span className="inline-flex rounded-full bg-gray-800 px-2.5 py-0.5 text-xs font-semibold text-gray-300">
                    {match.sport.name}
                  </span>
                </div>
                
                <div className="space-y-3 text-sm text-gray-400">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-plyx-green" />
                    <span>{new Date(match.dateTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-plyx-green" />
                    <span className="truncate">{match.location}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-plyx-green" />
                      <span>{match.acceptedPlayersCount} / {match.maxPlayers} Players</span>
                    </div>
                    <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                      {match.requiredSkillLevel}
                    </span>
                  </div>
                </div>
              </div>
              <div className="border-t border-gray-800 bg-plyx-black/50 px-6 py-4">
                <Link
                  to={`/matches/${match.id}`}
                  className="block w-full text-center rounded-md bg-gray-800 py-2 text-sm font-medium text-plyx-white transition-colors hover:bg-plyx-green hover:text-black"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
