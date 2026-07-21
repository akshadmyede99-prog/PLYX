import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import CreateMatch from './pages/CreateMatch';
import MatchDetails from './pages/MatchDetails';
import Notifications from './pages/Notifications';
import MyMatches from './pages/MyMatches';
import PlayerProfile from './pages/PlayerProfile';
import SportsSelection from './pages/SportsSelection';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes without Layout */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Routes with Layout */}
          <Route element={<Layout />}>
            {/* Protected Routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/create-match" element={<CreateMatch />} />
              <Route path="/matches/:id" element={<MatchDetails />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/my-matches" element={<MyMatches />} />
              <Route path="/player/:id" element={<PlayerProfile />} />
              <Route path="/sports-selection" element={<SportsSelection />} />
              {/* Add more protected routes here */}
            </Route>

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
