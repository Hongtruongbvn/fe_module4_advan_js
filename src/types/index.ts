// src/types/index.ts
export interface User {
  _id: string;
  username: string;
  email: string;
  avatar?: string;
  bio?: string;
  favoriteGenres?: string[];
  readingStats?: {
    booksReviewed: number;
    totalRatings: number;
    averageRating: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface Book {
  _id: string;
  nytBookId: string;
  primary_isbn13: string;
  title: string;
  author: string;
  description?: string;
  book_image?: string;
  amazon_product_url?: string;
  publisher?: string;
  rank?: number;
  weeks_on_list?: number;
  communityStats: {
    averageRating: number;
    totalReviews: number;
    totalVotes: number;
    totalLikes?: number;
  };
  ratings: Array<{
    userId: string;
    rating: number;
    ratedAt: string;
  }>;
  likes?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface BookComment {
  _id: string;
  user: User;
  book: Book | string;
  content: string;
  likes: string[];
  replies: Reply[];
  createdAt: string;
  updatedAt: string;
}

export interface LikeResponse {
  isLiked: boolean;
  totalLikes: number;
}

export interface LikedBook {
  _id: string;
  title: string;
  author: string;
  book_image?: string;
  description?: string;
  primary_isbn13: string;
  nytBookId?: string;
  communityStats: {
    totalLikes: number;
    averageRating: number;
    totalReviews: number;
  }
}

export interface Reply {
  _id: string;
  user: User;
  content: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token?: string; // Có thể không cần token nữa
}

export interface ApiError {
  message: string;
  status?: number;
}

// src/types/index.ts
export interface NYTBook {
  _id?: string;
  title: string;
  author: string;
  description: string;
  book_image: string;
  primary_isbn13: string;
  publisher?: string;
  rank?: number;
  weeks_on_list?: number;
  amazon_product_url?: string; // Thêm dòng này
}
export interface BookListResponse {
  results: {
    books: NYTBook[];
  };
}

export interface CommentsResponse {
  data: BookComment[];
  total: number;
}