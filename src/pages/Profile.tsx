import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { likesAPI, commentsAPI } from '../services/api';
import type { LikedBook, BookComment } from '../types';
import { Link } from 'react-router-dom';
import Navigation from '../components/Navigation';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [likedBooks, setLikedBooks] = useState<LikedBook[]>([]);
  const [comments, setComments] = useState<BookComment[]>([]);
  const [activeTab, setActiveTab] = useState<'liked' | 'reviews'>('liked');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

// Trong Profile.tsx - sửa useEffect fetchUserData
useEffect(() => {
  const fetchUserData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError('');
      
      if (activeTab === 'liked') {
        const likedResponse = await likesAPI.getLikedBooks();
        setLikedBooks(likedResponse.data);
      } else {
        const commentsResponse = await commentsAPI.getMyComments();
        setComments(commentsResponse.data);
      }
    } catch (error: any) {
      if (error.response?.status === 401) {
        // Không xử lý lỗi 401 - user có thể đã logout
        setLikedBooks([]);
        setComments([]);
      } else {
        console.error('Error fetching user data:', error);
        setError('Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  };

  fetchUserData();
}, [user, activeTab]);

  // Safe function to get user initial
  const getUserInitial = (username?: string) => {
    return username ? username.charAt(0).toUpperCase() : 'U';
  };

  // const getUsername = (comment: BookComment) => {
  //   if (typeof comment.user === 'object' && comment.user.username) {
  //     return comment.user.username;
  //   }
  //   return 'Unknown User';
  // };

  // Safe function to get book title
  const getBookTitle = (comment: BookComment) => {
    if (typeof comment.book === 'object' && comment.book.title) {
      return comment.book.title;
    }
    return 'Book';
  };

  // Safe function to get book author
  const getBookAuthor = (comment: BookComment) => {
    if (typeof comment.book === 'object' && comment.book.author) {
      return comment.book.author;
    }
    return 'Unknown Author';
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Please log in to view your profile</h2>
          <Link to="/login" className="text-blue-500 hover:text-blue-700">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  const getBookLink = (book: LikedBook) => {
    return `/book/${book.primary_isbn13 || book._id}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header với Navigation */}
      <header className="bg-gradient-to-r from-gray-800 to-gray-900 text-white shadow-lg">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <div className="logo">
              <Link to="/" className="text-2xl font-bold hover:text-gray-200 transition-colors">
                BookVibe
              </Link>
              <span className="text-sm opacity-80 block">NYT Reviews & Community</span>
            </div>
            <Navigation />
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <div className="flex items-center space-x-6">
            <div className="w-20 h-20 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-2xl font-bold">
                {getUserInitial(user.username)}
              </span>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800">{user.username}</h1>
              <p className="text-gray-600">{user.email}</p>
              {user.bio && (
                <p className="text-gray-600 mt-2">{user.bio}</p>
              )}
              <div className="flex space-x-4 mt-4 text-sm text-gray-500">
                <span>{likedBooks.length} liked books</span>
                <span>{comments.length} reviews</span>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-lg">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('liked')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'liked'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Liked Books
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'reviews'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                My Reviews
              </button>
            </nav>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-lg">Loading...</div>
              </div>
            ) : activeTab === 'liked' ? (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4">My Liked Books ({likedBooks.length})</h3>
                {likedBooks.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">You haven't liked any books yet.</p>
                    <p className="text-gray-400 mt-2">Start exploring and like books you're interested in!</p>
                    <Link 
                      to="/" 
                      className="inline-block mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
                    >
                      Browse Books
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {likedBooks.map((book) => (
                      <div key={book._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-center space-x-4">
                          <img 
                            src={book.book_image || '/api/placeholder/80/120'} 
                            alt={book.title}
                            className="w-16 h-24 object-cover rounded"
                          />
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-800 line-clamp-2 mb-1">
                              {book.title}
                            </h4>
                            <p className="text-gray-600 text-sm mb-2">by {book.author}</p>
                            <div className="flex items-center space-x-2 text-sm">
                              <span className="text-yellow-500">★ {book.communityStats?.averageRating?.toFixed(1) || '0.0'}</span>
                              <span className="text-gray-500">({book.communityStats?.totalReviews || 0} reviews)</span>
                            </div>
                            <Link 
                              to={getBookLink(book)}
                              className="text-blue-500 hover:text-blue-700 text-sm mt-2 inline-block"
                            >
                              View Details
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-bold text-gray-800 mb-4">My Reviews ({comments.length})</h3>
                {comments.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">You haven't written any reviews yet.</p>
                    <p className="text-gray-400 mt-2">Share your thoughts on the books you've read!</p>
                    <Link 
                      to="/" 
                      className="inline-block mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg transition-colors"
                    >
                      Browse Books
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {comments.map((comment) => (
                      <div key={comment._id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h4 className="font-semibold text-gray-800">
                              Review on {getBookTitle(comment)}
                            </h4>
                            <p className="text-gray-600 text-sm">by {getBookAuthor(comment)}</p>
                          </div>
                          <span className="text-sm text-gray-500">
                            {new Date(comment.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-gray-600 mb-3">{comment.content}</p>
                        <div className="flex space-x-4 text-sm">
                          <span className="text-gray-500">{comment.likes?.length || 0} likes</span>
                          <span className="text-gray-500">{comment.replies?.length || 0} replies</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-12 mt-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <h4 className="font-bold text-lg mb-4">BookVibe</h4>
              <p className="text-gray-300">
                Connecting readers through New York Times book reviews and community discussions.
              </p>
            </div>
            
            <div>
              <h5 className="font-bold mb-4">Data Provided By</h5>
              <p className="text-gray-300">New York Times Books API</p>
              <p className="text-gray-300">© 2024 The New York Times Company</p>
            </div>
            
            <div>
              <h5 className="font-bold mb-4">Legal</h5>
              <a href="#" className="block text-gray-300 hover:text-white mb-2">Terms of Service</a>
              <a href="#" className="block text-gray-300 hover:text-white mb-2">Privacy Policy</a>
              <a href="#" className="block text-gray-300 hover:text-white">API Terms</a>
            </div>
          </div>
          
          <div className="border-t border-gray-700 pt-8 text-center text-gray-400">
            <p>
              &copy; 2024 BookVibe. This product uses the NYT Books API but is not endorsed or certified by The New York Times.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Profile;