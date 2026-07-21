import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { AlertCircle, Loader2 } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await register(formData);
      // Backend doesn't auto-login on register, redirect to login
      navigate('/login');
    } catch (err) {
      if (err.response?.data?.errors) {
        // Joi validation errors usually come as an array
        setError(err.response.data.errors[0]?.message || 'Validation error');
      } else {
        setError(err.response?.data?.message || 'Failed to create account.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-plyx-black px-4 sm:px-6 lg:px-8 py-12">
      <div className="w-full max-w-md space-y-8 rounded-2xl bg-plyx-black-lighter/80 p-8 shadow-2xl backdrop-blur-xl border border-gray-800">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-plyx-white">
            Create an account
          </h2>
          <p className="mt-2 text-center text-sm text-gray-400">
            Join the PLYX community today
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-md bg-red-500/10 p-4 text-sm text-red-500 border border-red-500/20">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4 rounded-md shadow-sm">
            <div>
              <label htmlFor="name" className="sr-only">
                Full Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="relative block w-full appearance-none rounded-lg border border-gray-700 bg-plyx-black px-3 py-3 text-plyx-white placeholder-gray-500 focus:z-10 focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green sm:text-sm transition-colors"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="email" className="sr-only">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="relative block w-full appearance-none rounded-lg border border-gray-700 bg-plyx-black px-3 py-3 text-plyx-white placeholder-gray-500 focus:z-10 focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green sm:text-sm transition-colors"
                placeholder="Email address"
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div>
              <label htmlFor="password" className="sr-only">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                className="relative block w-full appearance-none rounded-lg border border-gray-700 bg-plyx-black px-3 py-3 text-plyx-white placeholder-gray-500 focus:z-10 focus:border-plyx-green focus:outline-none focus:ring-1 focus:ring-plyx-green sm:text-sm transition-colors"
                placeholder="Password (min 6 characters)"
                value={formData.password}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative flex w-full justify-center rounded-lg bg-plyx-green px-4 py-3 text-sm font-medium text-white hover:bg-plyx-green-hover focus:outline-none focus:ring-2 focus:ring-plyx-green focus:ring-offset-2 focus:ring-offset-plyx-black disabled:opacity-70 transition-all"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Sign up'
              )}
            </button>
          </div>
        </form>
        
        <div className="text-center text-sm text-gray-400">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-plyx-green hover:text-plyx-green-hover transition-colors">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
