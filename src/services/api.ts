import axios from 'axios';
import type { AuthResponse, Book, BookListResponse, BookComment, LikedBook } from '../types';

const API_BASE_URL = 'https://be-module4-advan-js.onrender.com/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const NYT_API_KEY = '0ZGc1WzQioIaKdAGQrNMTc9z45IMizf6';
const NYT_BASE_URL = 'https://api.nytimes.com/svc/books/v3';
const nytApi = axios.create({
  baseURL: NYT_BASE_URL,
});

// Request interceptor to add auth token if available
api.interceptors.request.use(
  (config) => {
    // You can add any auth tokens here if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.log('Authentication required');
      // Don't redirect automatically, let components handle it
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (userData: { username: string; email: string; password: string }): Promise<{ data: AuthResponse }> => 
    api.post('/auth/register', userData),
  
  login: (credentials: { email: string; password: string }): Promise<{ data: AuthResponse }> => 
    api.post('/auth/login', credentials),
  
  logout: (): Promise<{ data: any }> => 
    api.post('/auth/logout'),
  
  getMe: (): Promise<{ data: any }> => 
    api.get('/auth/me'),
  
  changePassword: (userId: string, passwords: { currentPassword: string; newPassword: string }): Promise<{ data: { message: string } }> => 
    api.put(`/auth/change-password/${userId}`, passwords),
};

export const nytAPI = {
  getBestSellers: (): Promise<{ data: any }> => 
    nytApi.get(`/lists.json?api-key=${NYT_API_KEY}`),

  getBooksByList: (listName: string): Promise<{ data: BookListResponse }> => 
    nytApi.get(`/lists/current/${listName}.json?api-key=${NYT_API_KEY}`),

  searchBooks: (query: string): Promise<{ data: any }> => 
    nytApi.get(`/reviews.json?title=${query}&api-key=${NYT_API_KEY}`),
};

export const booksAPI = {
  getAll: (): Promise<{ data: Book[] }> => api.get('/books'),
  getByIsbn: (isbn: string): Promise<{ data: Book }> => api.get(`/books/isbn/${isbn}`),
  getByNytId: (nytId: string): Promise<{ data: Book }> => api.get(`/books/nyt/${nytId}`),
  getBookByIdentifier: (identifier: string): Promise<{ data: Book }> => api.get(`/books/identifier/${identifier}`),
  create: (bookData: Partial<Book>): Promise<{ data: Book }> => api.post('/books', bookData),
  rateBook: (bookId: string, rating: number): Promise<{ data: Book }> => 
    api.post(`/books/${bookId}/rate`, { rating }),
  getUserRating: (bookId: string, userId: string): Promise<{ data: { rating: number } | null }> => 
    api.get(`/books/${bookId}/rating/${userId}`),
  getBookRatings: (bookId: string): Promise<{ data: Book['ratings'] }> => 
    api.get(`/books/${bookId}/ratings`),
  deleteRating: (bookId: string, userId: string): Promise<{ data: Book }> => 
    api.delete(`/books/${bookId}/rating/${userId}`),
};

export const likesAPI = {
  toggleLike: (bookId: string): Promise<{ data: Book }> => 
    api.post(`/books/${bookId}/like`),
  
  toggleLikeWithCreate: (bookIdentifier: string, bookData?: any): Promise<{ data: Book }> => 
    api.post('/books/like-with-create', { bookIdentifier, bookData }),
  
  getLikedBooks: (): Promise<{ data: LikedBook[] }> => 
    api.get('/books/my/liked'),
  
  getLikeStatus: (bookId: string): Promise<{ data: { isLiked: boolean } }> => 
    api.get(`/books/${bookId}/my-like-status`),
};

export const commentsAPI = {
  getByBook: (bookId: string): Promise<{ data: BookComment[] }> => 
    api.get(`/comments/book/${bookId}`),
  getMyComments: (): Promise<{ data: BookComment[] }> => 
    api.get('/comments/user/my-comments'),
  create: (commentData: { book: string; content: string }): Promise<{ data: BookComment }> => 
    api.post('/comments', commentData),
  update: (id: string, updateData: { content: string }): Promise<{ data: BookComment }> => 
    api.put(`/comments/${id}`, updateData),
  delete: (id: string): Promise<{ data: BookComment }> => api.delete(`/comments/${id}`),
  toggleLike: (id: string): Promise<{ data: BookComment }> => 
    api.post(`/comments/${id}/like`),
  addReply: (id: string, replyData: { content: string }): Promise<{ data: BookComment }> => 
    api.post(`/comments/${id}/reply`, replyData),
  deleteReply: (id: string, replyIndex: number): Promise<{ data: BookComment }> => 
    api.delete(`/comments/${id}/reply/${replyIndex}`),
};

export default api;