// src/components/Navigation.tsx
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navigation: React.FC = () => {
  const { user, logout, loading } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => {
    return location.pathname === path ? 'bg-white bg-opacity-20' : 'hover:bg-white hover:bg-opacity-10';
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <nav className="flex items-center space-x-4">
        <div className="text-white">Loading...</div>
      </nav>
    );
  }

  return (
    <nav className="flex items-center space-x-4">
      <Link 
        to="/" 
        className={`text-white px-3 py-2 rounded transition-colors ${isActive('/')}`}
      >
        Home
      </Link>
      <Link 
        to="/search" 
        className={`text-white px-3 py-2 rounded transition-colors ${isActive('/search')}`}
      >
        Browse
      </Link>
      <Link 
        to="/categories" 
        className={`text-white px-3 py-2 rounded transition-colors ${isActive('/categories')}`}
      >
        Categories
      </Link>
      
      {user ? (
        <div className="flex items-center space-x-4">
          <Link 
            to="/profile" 
            className={`text-white px-3 py-2 rounded transition-colors ${isActive('/profile')}`}
          >
            My Profile
          </Link>
          <button
            onClick={handleLogout}
            className="text-white hover:text-gray-200 transition-colors px-3 py-2 border border-white border-opacity-30 rounded-lg hover:bg-white hover:bg-opacity-10"
          >
            Logout
          </button>
          <span className="text-white text-sm bg-white bg-opacity-20 px-3 py-1 rounded-full">
            {user.username}
          </span>
        </div>
      ) : (
        <div className="flex items-center space-x-4">
          <Link 
            to="/login" 
            className="text-white hover:text-gray-200 transition-colors px-3 py-2"
          >
            Login
          </Link>
          <Link 
            to="/register" 
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Sign Up
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navigation;