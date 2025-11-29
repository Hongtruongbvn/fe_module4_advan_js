// src/pages/BookDetail.tsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { booksAPI, commentsAPI, likesAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Book, BookComment } from '../types';
import Navigation from '../components/Navigation';

const BookDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [book, setBook] = useState<Book | null>(null);
  const [comments, setComments] = useState<BookComment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [userRating, setUserRating] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState<string>('');

  useEffect(() => {
    // Trong BookDetail.tsx - sửa fetchBookData
const fetchBookData = async () => {
  if (!id) return;
  
  try {
    setLoading(true);
    
    // Thử tìm book bằng nhiều cách
    const bookPromises = [
      booksAPI.getBookByIdentifier(id).catch(() => null),
      booksAPI.getByNytId(id).catch(() => null),
      booksAPI.getByIsbn(id).catch(() => null)
    ];
    
    const bookResponses = await Promise.all(bookPromises);
    const foundBook = bookResponses.find(response => response?.data);
    
    if (foundBook) {
      setBook(foundBook.data);
      
      try {
        const commentsResponse = await commentsAPI.getByBook(foundBook.data._id);
        setComments(commentsResponse.data);
      } catch (commentError: any) {
        if (commentError.response?.status !== 404) {
          console.error('Error fetching comments:', commentError);
        }
        setComments([]);
      }

      // Fetch user rating và like status nếu đã login
      if (user) {
        try {
          const ratingResponse = await booksAPI.getUserRating(foundBook.data._id, user._id);
          if (ratingResponse.data) {
            setUserRating(ratingResponse.data.rating);
          }

          const likeStatusResponse = await likesAPI.getLikeStatus(foundBook.data._id);
          setIsLiked(likeStatusResponse.data.isLiked);
        } catch (statusError: any) {
          if (statusError.response?.status !== 404) {
            console.error('Error fetching user status:', statusError);
          }
        }
      }
    } else {
      setError('Book not found in our database');
    }
  } catch (error) {
    console.error('Error fetching book:', error);
    setError('Failed to load book details');
  } finally {
    setLoading(false);
  }
};

    fetchBookData();
  }, [id, user]);

  const handleRateBook = async (rating: number) => {
    if (!user || !book) {
      alert('Please login to rate books');
      return;
    }

    try {
      setIsSubmitting(true);
      await booksAPI.rateBook(book._id, rating);
      
      // Update local state
      setUserRating(rating);
      
      // Refresh book data to get updated community stats
      const bookResponse = await booksAPI.getBookByIdentifier(book._id);
      setBook(bookResponse.data);
      
    } catch (error) {
      console.error('Error rating book:', error);
      alert('Failed to rate book');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRating = async () => {
    if (!user || !book) return;

    try {
      await booksAPI.deleteRating(book._id, user._id);
      setUserRating(0);
      
      // Refresh book data
      const bookResponse = await booksAPI.getBookByIdentifier(book._id);
      setBook(bookResponse.data);
    } catch (error) {
      console.error('Error deleting rating:', error);
    }
  };

  const handleToggleLike = async () => {
    if (!user || !book) {
      alert('Please login to like books');
      return;
    }

    try {
      await likesAPI.toggleLikeWithCreate(book.primary_isbn13, {
        primary_isbn13: book.primary_isbn13,
        title: book.title,
        author: book.author,
        description: book.description,
        book_image: book.book_image,
        amazon_product_url: book.amazon_product_url,
        publisher: book.publisher,
        rank: book.rank,
        weeks_on_list: book.weeks_on_list
      });
      
      setIsLiked(!isLiked);
      
      // Refresh book data to get updated like count
      const bookResponse = await booksAPI.getBookByIdentifier(book._id);
      setBook(bookResponse.data);
    } catch (error) {
      console.error('Error toggling like:', error);
    }
  };

  const handleAddReply = async (commentId: string) => {
    if (!user || !replyContent.trim()) {
      alert('Please login and write a reply');
      return;
    }

    try {
      await commentsAPI.addReply(commentId, { content: replyContent.trim() });
      
      // Refresh comments to show the new reply
      const commentsResponse = await commentsAPI.getByBook(book!._id);
      setComments(commentsResponse.data);
      
      // Reset reply state
      setReplyingTo(null);
      setReplyContent('');
    } catch (error) {
      console.error('Error adding reply:', error);
      alert('Failed to add reply');
    }
  };

  const handleCancelReply = () => {
    setReplyingTo(null);
    setReplyContent('');
  };

  // Safe function to get user initial
  const getUserInitial = (username?: string) => {
    return username ? username.charAt(0).toUpperCase() : 'U';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-lg">Loading book details...</div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-gray-50 flex justify-center items-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Book Not Found</h2>
          <p className="text-gray-600 mb-4">{error || 'The requested book could not be found.'}</p>
          <Link to="/" className="text-blue-500 hover:text-blue-700">
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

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
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="md:flex">
            <div className="md:w-1/3 p-8 bg-gray-50 flex justify-center">
              <img 
                src={book.book_image || '/api/placeholder/300/400'} 
                alt={book.title}
                className="w-64 h-80 object-cover rounded-lg shadow-md"
              />
            </div>
            
            <div className="md:w-2/3 p-8">
              <h1 className="text-3xl font-bold text-gray-800 mb-2">{book.title}</h1>
              <p className="text-xl text-gray-600 mb-6">by {book.author}</p>
              
              <div className="flex items-center mb-6">
                <span className="text-2xl font-bold text-green-600">
                  {book.communityStats.averageRating.toFixed(1)}★
                </span>
                <span className="text-gray-500 ml-2">
                  ({book.communityStats.totalReviews} reviews)
                </span>
                <span className="text-gray-500 ml-4">
                  ❤️ {book.communityStats.totalLikes || 0} likes
                </span>
              </div>

              {/* Rating Section */}
              <div className="mb-6">
                <h3 className="font-bold text-gray-800 mb-2">Your Rating</h3>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleRateBook(star)}
                      disabled={isSubmitting}
                      className={`text-2xl ${star <= userRating ? 'text-yellow-500' : 'text-gray-300'} hover:text-yellow-400 disabled:opacity-50`}
                    >
                      ★
                    </button>
                  ))}
                  {userRating > 0 && (
                    <>
                      <span className="text-sm text-gray-600 ml-2">({userRating}/5)</span>
                      <button
                        onClick={handleDeleteRating}
                        className="text-sm text-red-500 hover:text-red-700 ml-4"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
                {!user && (
                  <p className="text-sm text-gray-500 mt-1">Please login to rate this book</p>
                )}
              </div>
              
              {book.description && (
                <div className="mb-6">
                  <h3 className="font-bold text-gray-800 mb-2">Description</h3>
                  <p className="text-gray-600 leading-relaxed">{book.description}</p>
                </div>
              )}
              
              <div className="flex flex-wrap gap-4 mb-6">
                <button
                  onClick={handleToggleLike}
                  className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
                    isLiked 
                      ? 'bg-red-500 hover:bg-red-600 text-white' 
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                  }`}
                >
                  {isLiked ? '❤️ Liked' : '🤍 Like'}
                </button>
                
                {book.amazon_product_url && (
                  <a 
                    href={book.amazon_product_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Buy on Amazon
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Comments Section */}
        <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Community Reviews ({comments.length})</h2>
          
          {comments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No reviews yet. Be the first to share your thoughts!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {comments.map((comment) => (
                <div key={comment._id} className="border-b border-gray-200 pb-6 last:border-b-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                        <span className="font-semibold text-gray-600">
                          {getUserInitial(comment.user?.username)}
                        </span>
                      </div>
                      <span className="font-semibold text-gray-800">
                        {comment.user?.username || 'Unknown User'}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(comment.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 leading-relaxed mb-3">{comment.content}</p>
                  
                  {/* Reply Button */}
                  <div className="flex space-x-4 text-sm mb-3">
                    <button 
                      onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                      className="text-blue-500 hover:text-blue-700 transition-colors font-medium"
                    >
                      {replyingTo === comment._id ? 'Cancel Reply' : 'Reply'}
                    </button>
                    <span className="text-gray-500">{comment.replies?.length || 0} replies</span>
                  </div>

                  {/* Reply Form */}
                  {replyingTo === comment._id && (
                    <div className="mt-3 pl-4 border-l-2 border-blue-200">
                      <textarea
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="Write your reply..."
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        rows={3}
                      />
                      <div className="flex justify-end space-x-2 mt-2">
                        <button
                          onClick={handleCancelReply}
                          className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleAddReply(comment._id)}
                          disabled={!replyContent.trim()}
                          className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Post Reply
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Replies List */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-4 space-y-3 pl-4 border-l-2 border-gray-200">
                      <h4 className="font-semibold text-gray-700 text-sm mb-2">Replies:</h4>
                      {comment.replies.map((reply, index) => (
                        <div key={index} className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center">
                                <span className="font-semibold text-blue-600 text-xs">
                                  {getUserInitial(reply.user?.username)}
                                </span>
                              </div>
                              <span className="font-semibold text-gray-700 text-sm">
                                {reply.user?.username || 'Unknown User'}
                              </span>
                            </div>
                            <span className="text-gray-500 text-xs">
                              {new Date(reply.createdAt || new Date()).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="text-gray-600 text-sm">{reply.content}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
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

export default BookDetail;