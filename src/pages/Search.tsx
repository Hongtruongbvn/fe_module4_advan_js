// src/pages/Search.tsx
import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { nytAPI, likesAPI } from '../services/api';
import type { NYTBook } from '../types';
import { useAuth } from '../context/AuthContext';
import Navigation from './Navigation';

const Search: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const categoryName = searchParams.get('name') || '';
  
  const [searchResults, setSearchResults] = useState<NYTBook[]>([]);
  const [allBooks, setAllBooks] = useState<NYTBook[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [likedBooks, setLikedBooks] = useState<Set<string>>(new Set());
  
  const { user } = useAuth();

  // Danh sách các list từ NYT API
  const nytLists = [
    'hardcover-fiction',
    'hardcover-nonfiction', 
    'trade-fiction-paperback',
    'paperback-nonfiction',
    'advice-how-to-and-miscellaneous',
    'childrens-middle-grade-hardcover',
    'picture-books',
    'series-books',
    'young-adult-hardcover'
  ];

  useEffect(() => {
    const fetchAllBooks = async () => {
      try {
        setLoading(true);
        
        // Fetch books từ nhiều list khác nhau
        const bookPromises = nytLists.map(listName => 
          nytAPI.getBooksByList(listName).catch(() => ({ data: { results: { books: [] } } }))
        );

        const responses = await Promise.all(bookPromises);
        
        // Gom tất cả sách lại và loại bỏ trùng lặp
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
        performSearch(query, category, allBooksData);
      } catch (error) {
        console.error('Error fetching books:', error);
        setError('Failed to load books');
      } finally {
        setLoading(false);
      }
    };

    fetchAllBooks();
  }, [query, category]);

  useEffect(() => {
    const fetchLikedBooks = async () => {
      if (user) {
        try {
          const response = await likesAPI.getLikedBooks();
          const likedBookIds = new Set(response.data.map((book: any) => book._id || book.primary_isbn13));
          setLikedBooks(likedBookIds);
        } catch (error) {
          console.error('Error fetching liked books:', error);
        }
      }
    };

    fetchLikedBooks();
  }, [user]);

  const performSearch = (searchQuery: string, searchCategory: string, booksData: NYTBook[] = allBooks) => {
    setLoading(true);
    setError('');
    
    try {
      let filteredBooks = booksData;
      
      // Tìm kiếm theo query
      if (searchQuery) {
        filteredBooks = booksData.filter(book => 
          book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          book.description?.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
      
      // Lọc theo category (giả lập - trong thực tế cần API hỗ trợ)
      if (searchCategory) {
        filteredBooks = filteredBooks.filter(book => {
          // Giả lập filter dựa trên description hoặc title
          const bookText = (book.title + ' ' + book.description + ' ' + book.author).toLowerCase();
          return bookText.includes(searchCategory.toLowerCase());
        });
      }
      
      setSearchResults(filteredBooks);
    } catch (error) {
      console.error('Search error:', error);
      setError('Failed to search books');
    } finally {
      setLoading(false);
    }
  };

  const handleLikeBook = async (book: NYTBook, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      return;
    }

    try {
      const bookId = book.primary_isbn13;
      
      await likesAPI.toggleLike(bookId);
      
      setLikedBooks(prev => {
        const newSet = new Set(prev);
        if (newSet.has(bookId)) {
          newSet.delete(bookId);
        } else {
          newSet.add(bookId);
        }
        return newSet;
      });
    } catch (error) {
      console.error('Error liking book:', error);
    }
  };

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

      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            {query && `Search Results for "${query}"`}
            {category && `Books in ${categoryName || category}`}
            {!query && !category && 'Search Books'}
          </h1>
          
          {!query && !category && (
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
              Enter a search term or browse categories to find books
            </div>
          )}
        </div>

        {loading && (
          <div className="flex justify-center items-center py-12">
            <div className="text-lg">Searching...</div>
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {(query || category) && !loading && (
          <div>
            <p className="text-gray-600 mb-6">
              Found {searchResults.length} results
              {query && ` for "${query}"`}
              {category && ` in ${categoryName || category}`}
            </p>
            
            {searchResults.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 text-lg">No books found matching your search.</p>
                <p className="text-gray-400 mt-2">Try different keywords or browse categories.</p>
                <Link 
                  to="/categories" 
                  className="inline-block mt-4 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors"
                >
                  Browse Categories
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {searchResults.map((book) => {
                  const bookId = book.primary_isbn13;
                  const isLiked = likedBooks.has(bookId);
                  
                  return (
                    <div key={book.primary_isbn13} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow border border-gray-200">
                      <div className="p-4 bg-gray-50 flex justify-center">
                        <img 
                          src={book.book_image || '/api/placeholder/150/200'} 
                          alt={book.title}
                          className="h-48 w-32 object-cover rounded"
                        />
                      </div>
                      
                      <div className="p-6">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-bold text-lg text-gray-800 line-clamp-2 flex-1">
                            {book.title}
                          </h3>
                          <button
                            onClick={(e) => handleLikeBook(book, e)}
                            className={`ml-2 p-1 rounded-full ${
                              isLiked ? 'text-red-500' : 'text-gray-400'
                            } hover:text-red-500 transition-colors`}
                          >
                            {isLiked ? '❤️' : '🤍'}
                          </button>
                        </div>
                        <p className="text-gray-600 mb-2">by {book.author}</p>
                        <p className="text-gray-500 text-sm line-clamp-3 mb-4">
                          {book.description}
                        </p>
                        
                        <div className="flex justify-between items-center">
                          <span className="bg-red-500 text-white px-2 py-1 rounded text-xs font-bold">
                            NYT Review
                          </span>
                          <Link 
                            to={`/book/${book.primary_isbn13}`}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded transition-colors text-sm"
                          >
                            View Details
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Search;