// src/pages/Categories.tsx
import React from 'react';
import {  useNavigate } from 'react-router-dom';
import Navigation from './Navigation';

const Categories: React.FC = () => {
  const navigate = useNavigate();
  
  const categories = [
    { name: 'Fiction', query: 'fiction', count: 245, color: 'bg-blue-500' },
    { name: 'Non-Fiction', query: 'nonfiction', count: 189, color: 'bg-green-500' },
    { name: 'Mystery', query: 'mystery', count: 156, color: 'bg-purple-500' },
    { name: 'Science Fiction', query: 'science-fiction', count: 134, color: 'bg-orange-500' },
    { name: 'Biography', query: 'biography', count: 98, color: 'bg-red-500' },
    { name: 'History', query: 'history', count: 87, color: 'bg-indigo-500' },
    { name: 'Romance', query: 'romance', count: 76, color: 'bg-pink-500' },
    { name: 'Fantasy', query: 'fantasy', count: 65, color: 'bg-yellow-500' },
    { name: 'Thriller', query: 'thriller', count: 54, color: 'bg-gray-500' },
  ];

  const handleCategoryClick = (categoryName: string, categoryQuery: string) => {
    // Điều hướng đến trang search với category
    navigate(`/search?category=${categoryQuery}&name=${encodeURIComponent(categoryName)}`);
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
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Book Categories</h1>
        <p className="text-gray-600 mb-8">Browse books by category</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category) => (
            <div 
              key={category.name} 
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer border border-gray-200"
              onClick={() => handleCategoryClick(category.name, category.query)}
            >
              <div className={`w-12 h-12 ${category.color} rounded-lg flex items-center justify-center text-white font-bold mb-4`}>
                {category.name.charAt(0)}
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">{category.name}</h3>
              <p className="text-gray-600 mb-4">{category.count} books</p>
              <button 
                className="mt-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded transition-colors w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCategoryClick(category.name, category.query);
                }}
              >
                Explore
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Categories;