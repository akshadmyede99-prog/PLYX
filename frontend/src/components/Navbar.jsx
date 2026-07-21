import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Menu, X, LogOut, User as UserIcon, Bell } from 'lucide-react';
import clsx from 'clsx';
import api from '../api/axios';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (user) {
        try {
          const res = await api.get('/notifications?limit=1');
          setUnreadCount(res.data.data.pagination.unreadCount || 0);
        } catch (error) {
          // Silent error
        }
      }
    };
    fetchUnreadCount();
  }, [user, location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-plyx-black-lighter bg-plyx-black/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          {/* 
            To use your own logo:
            1. Save your logo file as 'logo.png'
            2. Place it inside the 'frontend/public' folder 
          */}
          <img 
            src="/logo.png" 
            alt="PLYX Logo" 
            className="h-10 w-auto object-contain"
            onError={(e) => {
              // Fallback to text if logo.png is missing
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          {/* Fallback UI if image doesn't load */}
          <div className="hidden items-center gap-2" style={{ display: 'none' }}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-plyx-green font-bold text-white">
              P
            </div>
            <span className="text-xl font-bold tracking-tight text-plyx-white">PLYX</span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex md:items-center md:gap-6">
          {user ? (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-gray-300 transition-colors hover:text-plyx-green">
                Dashboard
              </Link>
              <Link to="/my-matches" className="text-sm font-medium text-gray-300 transition-colors hover:text-plyx-green">
                My Matches
              </Link>
              <Link to="/profile" className="text-sm font-medium text-gray-300 transition-colors hover:text-plyx-green">
                Profile
              </Link>
              <div className="h-4 w-px bg-gray-700"></div>
              <Link to="/create-match" className="rounded-md bg-plyx-green px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-plyx-green-hover">
                Host Match
              </Link>
              <div className="h-4 w-px bg-gray-700"></div>
              <Link to="/notifications" className="relative text-gray-300 transition-colors hover:text-plyx-green">
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-gray-300">
                  <UserIcon className="h-4 w-4" />
                  <span>{user.email}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-md bg-plyx-black-lighter px-3 py-1.5 text-sm font-medium text-gray-300 transition-colors hover:bg-gray-700 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <Link to="/login" className="text-sm font-medium text-gray-300 transition-colors hover:text-plyx-white">
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-md bg-plyx-green px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-plyx-green-hover"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex items-center md:hidden">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="text-gray-300 hover:text-white focus:outline-none"
            aria-label="Toggle navigation menu"
            aria-expanded={isOpen}
          >
            {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <div className={clsx('md:hidden', isOpen ? 'block' : 'hidden')}>
        <div className="space-y-1 bg-plyx-black px-2 pb-3 pt-2 shadow-lg">
          {user ? (
            <>
              <Link
                to="/dashboard"
                className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
                onClick={() => setIsOpen(false)}
              >
                Dashboard
              </Link>
              <Link
                to="/my-matches"
                className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
                onClick={() => setIsOpen(false)}
              >
                My Matches
              </Link>
              <Link
                to="/profile"
                className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
                onClick={() => setIsOpen(false)}
              >
                Profile
              </Link>
              <Link
                to="/notifications"
                className="flex justify-between rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
                onClick={() => setIsOpen(false)}
              >
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="flex h-5 items-center justify-center rounded-full bg-red-500 px-2 text-xs font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                to="/create-match"
                className="block rounded-md px-3 py-2 text-base font-medium text-plyx-green hover:bg-plyx-black-lighter hover:text-plyx-green-hover"
                onClick={() => setIsOpen(false)}
              >
                Host Match
              </Link>
              <button
                onClick={() => {
                  setIsOpen(false);
                  handleLogout();
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
              >
                <LogOut className="h-5 w-5" />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="block rounded-md px-3 py-2 text-base font-medium text-gray-300 hover:bg-plyx-black-lighter hover:text-white"
                onClick={() => setIsOpen(false)}
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="block rounded-md bg-plyx-green px-3 py-2 text-base font-medium text-white hover:bg-plyx-green-hover"
                onClick={() => setIsOpen(false)}
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
