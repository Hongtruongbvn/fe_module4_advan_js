// src/pages/Home.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { nytAPI, likesAPI } from '../services/api';
import BookModal from '../components/BookModal';
import type { NYTBook, LikedBook } from '../types';
import Navigation from '../components/Navigation';
import { useAuth } from '../context/AuthContext';

const Home: React.FC = () => {
  const [featuredBooks, setFeaturedBooks] = useState<NYTBook[]>([]);
  const [allBooks, setAllBooks] = useState<NYTBook[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBook, setSelectedBook] = useState<NYTBook | null>(null);
  const [showModal, setShowModal] = useState<boolean>(false);
  const [likedBooks, setLikedBooks] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [booksPerPage] = useState<number>(9);
  
  const navigate = useNavigate();
  const { user } = useAuth();

  const nytLists = [
    'hardcover-fiction',
    'hardcover-nonfiction', 
    'trade-fiction-paperback',
    'paperback-nonfiction'
  ];

  useEffect(() => {
    const fetchAllBooks = async () => {
      try {
        setLoading(true);
        
        const bookPromises = nytLists.map(listName => 
          nytAPI.getBooksByList(listName).catch(() => ({ data: { results: { books: [] } } }))
        );

        const responses = await Promise.all(bookPromises);
        
        const allBooksData: NYTBook[] = [];
        const seenBooks = new Set<string>();

        responses.forEach(response => {
          const books = response.data.results?.books || [];
          books.forEach((book: NYTBook) => {
            if (!seenBooks.has(book.primary_isbn13)) {
              seenBooks.add(book.primary_isbn13);
              allBooksData.push(book);
            }
          });
        });

        setAllBooks(allBooksData);
        setFeaturedBooks(allBooksData.slice(0, 6)); 
      } catch (error) {
        console.error('Error fetching books:', error);
        setError('Failed to load books');
      } finally {
        setLoading(false);
      }
    };

    fetchAllBooks();
  }, []);

// Trong Home.tsx - sửa useEffect fetchLikedBooks
useEffect(() => {
  const fetchLikedBooks = async () => {
    if (!user) {
      setLikedBooks(new Set()); // User chưa login, không có liked books
      return;
    }
    
    try {
      const response = await likesAPI.getLikedBooks();
      const likedBookIds = new Set(response.data.map((book: LikedBook) => book.primary_isbn13 || book._id));
      setLikedBooks(likedBookIds);
    } catch (error: any) {
      if (error.response?.status === 401) {
        // User không authenticated, không cần xử lý lỗi
        setLikedBooks(new Set());
      } else {
        console.error('Error fetching liked books:', error);
      }
    }
  };

  fetchLikedBooks();
}, [user]);
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleBookClick = (book: NYTBook) => {
    setSelectedBook(book);
    setShowModal(true);
  };

const handleLikeBook = async (book: NYTBook, e: React.MouseEvent) => {
  e.stopPropagation();
  if (!user) {
    navigate('/login');
    return;
  }

  try {
    const bookId = book.primary_isbn13;
    
    // Sử dụng endpoint mới với auto-create
    await likesAPI.toggleLikeWithCreate(bookId, {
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
    
    setLikedBooks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(bookId)) {
        newSet.delete(bookId);
      } else {
        newSet.add(bookId);
      }
      return newSet;
    });
  } catch (error: any) {
    console.error('Error liking book:', error);
    if (error.response?.status === 401) {
      // Redirect to login if unauthorized
      navigate('/login');
    } else {
      // Fallback: toggle locally even if API fails
      setLikedBooks(prev => {
        const newSet = new Set(prev);
        const bookId = book.primary_isbn13;
        if (newSet.has(bookId)) {
          newSet.delete(bookId);
        } else {
          newSet.add(bookId);
        }
        return newSet;
      });
    }
  }
};

  const closeModal = () => {
    setShowModal(false);
    setSelectedBook(null);
  };

  const indexOfLastBook = currentPage * booksPerPage;
  const indexOfFirstBook = indexOfLastBook - booksPerPage;
  const currentBooks = allBooks.slice(indexOfFirstBook, indexOfLastBook);
  const totalPages = Math.ceil(allBooks.length / booksPerPage);

  const paginate = (pageNumber: number) => setCurrentPage(pageNumber);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-lg">Loading books...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-red-500 text-lg">{error}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-gray-800 to-gray-900 text-white shadow-lg">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center py-4">
            <div className="logo">
              <h1 className="text-2xl font-bold">BookVibe</h1>
              <span className="text-sm opacity-80">NYT Reviews & Community</span>
            </div>
            <Navigation />
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-br from-purple-600 to-blue-700 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl font-bold mb-4">Discover Your Next Favorite Book</h2>
          <p className="text-xl mb-8 opacity-90">
            Search through New York Times book reviews and join our reading community
          </p>
          
          <div className="max-w-4xl mx-auto">
            <form onSubmit={handleSearch} className="mb-6">
              <div className="flex shadow-lg rounded-lg overflow-hidden">
                <input
                  type="text"
                  placeholder="Search by book title, author, or ISBN..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 px-6 py-4 text-gray-800 focus:outline-none text-lg"
                />
                <button
                  type="submit"
                  className="bg-red-500 hover:bg-red-600 px-8 py-4 font-semibold transition-colors"
                >
                  Search
                </button>
              </div>
            </form>
            
            <div className="flex justify-center">
              <Link 
                to="/categories"
                className="bg-white text-purple-600 hover:bg-gray-100 px-6 py-3 rounded-lg font-semibold transition-colors"
              >
                Browse Categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl font-bold text-center mb-12 text-gray-800">
            Featured NYT Reviews
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featuredBooks.map((book) => {
              const bookId = book.primary_isbn13;
              const isLiked = likedBooks.has(bookId);
              
              return (
                <article 
                  key={book.primary_isbn13} 
                  className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border border-gray-100 cursor-pointer"
                  onClick={() => handleBookClick(book)}
                >
                  <div className="relative bg-gray-50 p-6 text-center">
                    <img 
                      src={book.book_image || '/api/placeholder/200/300'} 
                      alt={book.title}
                      className="w-40 h-60 object-cover rounded-lg shadow-md mx-auto"
                    />
                    <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm font-bold">
                      4.5★
                    </div>
                    <button
                      onClick={(e) => handleLikeBook(book, e)}
                      className={`absolute top-4 left-4 p-2 rounded-full ${
                        isLiked 
                          ? 'bg-red-500 text-white' 
                          : 'bg-white text-gray-600 hover:bg-red-500 hover:text-white'
                      } transition-colors`}
                    >
                      {isLiked ? '❤️' : '🤍'}
                    </button>
                  </div>
                  
                  <div className="p-6">
                    <h4 className="font-bold text-xl mb-2 text-gray-800 line-clamp-2">
                      {book.title}
                    </h4>
                    <p className="text-gray-600 mb-2">by {book.author}</p>
                    
                    <div className="mb-4">
                      <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold">
                        NYT Review
                      </span>
                      <p className="text-gray-600 italic mt-2 text-sm line-clamp-2">
                        {book.description || "A beautiful exploration of life's possibilities..."}
                      </p>
                    </div>
                    
                    <button 
                      onClick={() => handleBookClick(book)}
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-lg font-semibold transition-colors"
                    >
                      View Details & Reviews
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-16 bg-gray-50">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl font-bold text-center mb-12 text-gray-800">
            All Books ({allBooks.length})
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
            {currentBooks.map((book) => {
              const bookId = book.primary_isbn13;
              const isLiked = likedBooks.has(bookId);
              
              return (
                <article 
                  key={book.primary_isbn13} 
                  className="bg-white rounded-lg shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden border border-gray-100 cursor-pointer"
                  onClick={() => handleBookClick(book)}
                >
                  <div className="flex p-4">
                    <div className="relative">
                      <img 
                        src={book.book_image || '/api/placeholder/100/150'} 
                        alt={book.title}
                        className="w-20 h-28 object-cover rounded shadow"
                      />
                      <button
                        onClick={(e) => handleLikeBook(book, e)}
                        className={`absolute -top-1 -left-1 p-1 rounded-full ${
                          isLiked ? 'text-red-500' : 'text-gray-400'
                        } hover:text-red-500 transition-colors`}
                      >
                        {isLiked ? '❤️' : '🤍'}
                      </button>
                    </div>
                    
                    <div className="ml-4 flex-1">
                      <h4 className="font-semibold text-gray-800 line-clamp-2 mb-1">
                        {book.title}
                      </h4>
                      <p className="text-gray-600 text-sm mb-2">by {book.author}</p>
                      <p className="text-gray-500 text-xs line-clamp-2">
                        {book.description || "No description available."}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              {[...Array(totalPages)].map((_, index) => (
                <button
                  key={index + 1}
                  onClick={() => paginate(index + 1)}
                  className={`px-4 py-2 rounded-md ${
                    currentPage === index + 1
                      ? 'bg-blue-500 text-white'
                      : 'bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {index + 1}
                </button>
              ))}
              
              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </section>

      <footer className="bg-gray-800 text-white py-12">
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

      {showModal && selectedBook && (
        <BookModal 
          book={selectedBook} 
          onClose={closeModal}
          isLiked={likedBooks.has(selectedBook.primary_isbn13)}
          onLikeToggle={(e) => handleLikeBook(selectedBook, e)}
        />
      )}
    </div>
  );
};

export default Home;