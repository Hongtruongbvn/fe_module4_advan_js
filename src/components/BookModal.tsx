// src/components/BookModal.tsx
import React, { useState, useEffect } from 'react';
import type { NYTBook, BookComment } from '../types';
import { useAuth } from '../context/AuthContext';
import { booksAPI, commentsAPI } from '../services/api';

interface BookModalProps {
  book: NYTBook;
  onClose: () => void;
  isLiked: boolean;
  onLikeToggle: (e: React.MouseEvent) => Promise<void>;
}

const BookModal: React.FC<BookModalProps> = ({ 
  book, 
  onClose, 
  isLiked, 
  onLikeToggle 
}) => {
  const { user } = useAuth();
  const [comments, setComments] = useState<BookComment[]>([]);
  const [newComment, setNewComment] = useState<string>('');
  const [userRating, setUserRating] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'details' | 'reviews'>('details');
  const [communityStats, setCommunityStats] = useState({
    averageRating: 4.5,
    totalReviews: 120,
    totalLikes: 85
  });
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState<string>('');

  useEffect(() => {
    fetchComments();
    if (user) {
      fetchUserRating();
    }
  }, [book, user]);

const fetchComments = async () => {
  try {
    const bookResponse = await booksAPI.getBookByIdentifier(book.primary_isbn13).catch(() => null);
    if (bookResponse?.data?._id) {
      const commentsResponse = await commentsAPI.getByBook(bookResponse.data._id);
      setComments(commentsResponse.data);
    } else {
      // Book chưa tồn tại trong database, không có comments
      setComments([]);
    }
  } catch (error: any) {
    if (error.response?.status !== 404) { // Chỉ log lỗi không phải 404
      console.error('Error fetching comments:', error);
    }
    setComments([]);
  }
};
const fetchUserRating = async () => {
  if (!user) return;
  
  try {
    const bookResponse = await booksAPI.getBookByIdentifier(book.primary_isbn13).catch(() => null);
    if (bookResponse?.data?._id) {
      const ratingResponse = await booksAPI.getUserRating(bookResponse.data._id, user._id);
      if (ratingResponse.data) {
        setUserRating(ratingResponse.data.rating);
      }
    }
  } catch (error: any) {
    if (error.response?.status !== 404) {
      console.error('Error fetching user rating:', error);
    }
  }
};

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleLikeClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      alert('Please login to like books');
      return;
    }
    await onLikeToggle(e);
    setCommunityStats(prev => ({
      ...prev,
      totalLikes: isLiked ? prev.totalLikes - 1 : prev.totalLikes + 1
    }));
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;

    try {
      setIsSubmitting(true);
      
      let bookId = book._id;
      if (!bookId) {
        const bookResponse = await booksAPI.getBookByIdentifier(book.primary_isbn13).catch(() => null);
        if (bookResponse?.data?._id) {
          bookId = bookResponse.data._id;
        } else {
          const newBook = await booksAPI.create({
            nytBookId: book.primary_isbn13,
            primary_isbn13: book.primary_isbn13,
            title: book.title,
            author: book.author,
            description: book.description,
            book_image: book.book_image,
            amazon_product_url: book.amazon_product_url
          });
          bookId = newBook.data._id;
        }
      }

      await commentsAPI.create({
        book: bookId,
        content: newComment.trim()
      });

      await fetchComments();
      setNewComment('');
      
      setCommunityStats(prev => ({
        ...prev,
        totalReviews: prev.totalReviews + 1
      }));
    } catch (error) {
      console.error('Error adding comment:', error);
      alert('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddReply = async (commentId: string) => {
    if (!user || !replyContent.trim()) return;

    try {
      await commentsAPI.addReply(commentId, { content: replyContent.trim() });
      await fetchComments();
      setReplyingTo(null);
      setReplyContent('');
    } catch (error) {
      console.error('Error adding reply:', error);
      alert('Failed to add reply');
    }
  };

  const handleRateBook = async (rating: number) => {
    if (!user) {
      alert('Please login to rate books');
      return;
    }

    try {
      setIsSubmitting(true);
      
      let bookId = book._id;
      if (!bookId) {
        const bookResponse = await booksAPI.getBookByIdentifier(book.primary_isbn13).catch(() => null);
        if (bookResponse?.data?._id) {
          bookId = bookResponse.data._id;
        } else {
          const newBook = await booksAPI.create({
            nytBookId: book.primary_isbn13,
            primary_isbn13: book.primary_isbn13,
            title: book.title,
            author: book.author,
            description: book.description,
            book_image: book.book_image,
            amazon_product_url: book.amazon_product_url
          });
          bookId = newBook.data._id;
        }
      }

      await booksAPI.rateBook(bookId, rating);
      setUserRating(rating);
      
      setCommunityStats(prev => ({
        ...prev,
        averageRating: ((prev.averageRating * prev.totalReviews) + rating) / (prev.totalReviews + 1),
        totalReviews: prev.totalReviews + 1
      }));
    } catch (error) {
      console.error('Error rating book:', error);
      alert('Failed to rate book');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRating = async () => {
    if (!user) return;

    try {
      const bookResponse = await booksAPI.getBookByIdentifier(book.primary_isbn13);
      if (bookResponse?.data?._id) {
        await booksAPI.deleteRating(bookResponse.data._id, user._id);
        setUserRating(0);
        
        setCommunityStats(prev => ({
          ...prev,
          totalReviews: Math.max(0, prev.totalReviews - 1)
        }));
      }
    } catch (error) {
      console.error('Error deleting rating:', error);
    }
  };

  // Safe function to get user initial
  const getUserInitial = (username?: string) => {
    return username ? username.charAt(0).toUpperCase() : 'U';
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-2xl font-bold text-gray-800">{book.title}</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Tabs */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="flex space-x-8">
              <button
                onClick={() => setActiveTab('details')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'details'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Book Details
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'reviews'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                Reviews ({comments.length})
              </button>
            </nav>
          </div>

          {activeTab === 'details' ? (
            /* Book Details Tab */
            <div className="flex flex-col md:flex-row gap-6">
              {/* Book Cover */}
              <div className="flex-shrink-0">
                <img 
                  src={book.book_image || '/api/placeholder/200/300'} 
                  alt={book.title}
                  className="w-48 h-64 object-cover rounded-lg shadow-md mx-auto"
                />
                <div className="flex justify-center mt-4 space-x-4">
                  <button
                    onClick={handleLikeClick}
                    className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                      isLiked 
                        ? 'bg-red-500 hover:bg-red-600 text-white' 
                        : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                    }`}
                  >
                    {isLiked ? '❤️ Liked' : '🤍 Like'}
                  </button>
                </div>
              </div>

              {/* Book Info */}
              <div className="flex-1">
                <p className="text-xl text-gray-600 mb-4">by {book.author}</p>
                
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
                  <div className="mb-4">
                    <h3 className="font-bold text-gray-800 mb-2">Description</h3>
                    <p className="text-gray-600 leading-relaxed">{book.description}</p>
                  </div>
                )}

                {book.publisher && (
                  <div className="mb-2">
                    <span className="font-semibold text-gray-800">Publisher: </span>
                    <span className="text-gray-600">{book.publisher}</span>
                  </div>
                )}

                {book.rank && (
                  <div className="mb-2">
                    <span className="font-semibold text-gray-800">NYT Rank: </span>
                    <span className="text-gray-600">#{book.rank}</span>
                  </div>
                )}

                {book.weeks_on_list && (
                  <div className="mb-4">
                    <span className="font-semibold text-gray-800">Weeks on List: </span>
                    <span className="text-gray-600">{book.weeks_on_list}</span>
                  </div>
                )}

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-bold text-gray-800 mb-2">Community Stats</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="flex items-center">
                      <span className="text-yellow-500 mr-1">★</span>
                      <span>{communityStats.averageRating.toFixed(1)}/5 ({communityStats.totalReviews} reviews)</span>
                    </div>
                    <div className="flex items-center">
                      <span className="text-red-500 mr-1">❤️</span>
                      <span>{communityStats.totalLikes} likes</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Reviews Tab */
            <div>
              {/* Add Comment Form */}
              {user ? (
                <form onSubmit={handleAddComment} className="mb-6">
                  <textarea
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Share your thoughts about this book..."
                    className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                    disabled={isSubmitting}
                  />
                  <div className="flex justify-end mt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting || !newComment.trim()}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? 'Posting...' : 'Post Review'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                  <p className="text-blue-800">
                    Please login to share your review.
                  </p>
                </div>
              )}

              {/* Comments List */}
              <div className="space-y-4">
                {comments.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No reviews yet. Be the first to share your thoughts!</p>
                  </div>
                ) : (
                  comments.map((comment) => (
                    <div key={comment._id} className="border border-gray-200 rounded-lg p-4">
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
                      <div className="flex space-x-4 text-sm">
                        <button 
                          onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                          className="text-blue-500 hover:text-blue-700 transition-colors"
                        >
                          Reply
                        </button>
                      </div>

                      {/* Reply Form */}
                      {replyingTo === comment._id && (
                        <div className="mt-3 pl-4 border-l-2 border-blue-200">
                          <textarea
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="Write your reply..."
                            className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            rows={2}
                          />
                          <div className="flex justify-end space-x-2 mt-2">
                            <button
                              onClick={() => setReplyingTo(null)}
                              className="px-3 py-1 text-gray-600 hover:text-gray-800"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleAddReply(comment._id)}
                              disabled={!replyContent.trim()}
                              className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-1 rounded transition-colors disabled:opacity-50"
                            >
                              Post Reply
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Replies List */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3 space-y-2 pl-4 border-l-2 border-gray-200">
                          {comment.replies.map((reply, index) => (
                            <div key={index} className="text-sm">
                              <div className="flex items-center space-x-2">
                                <span className="font-semibold text-gray-700">
                                  {reply.user?.username || 'Unknown User'}
                                </span>
                                <span className="text-gray-500">•</span>
                                <span className="text-gray-500 text-xs">
                                  {new Date(reply.createdAt || new Date()).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="text-gray-600 mt-1">{reply.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Action Buttons - Chỉ giữ lại Write Review và Buy on Amazon */}
          <div className="flex flex-wrap gap-3 mt-6 pt-6 border-t border-gray-200">
            <button 
              onClick={() => setActiveTab('reviews')}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg font-semibold transition-colors"
            >
              Write Review
            </button>
            {book.amazon_product_url && (
              <a 
                href={book.amazon_product_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-white py-3 rounded-lg font-semibold transition-colors text-center"
              >
                Buy on Amazon
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookModal;