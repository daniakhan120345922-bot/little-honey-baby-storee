import axios from 'axios';
import toast from 'react-hot-toast';

// Use Vite proxy in development, direct URL in production
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      toast.error('Network error. Please check if the backend server is running.');
      console.error('Network Error:', error);
    }
    // Handle timeout errors
    else if (error.code === 'ECONNABORTED') {
      toast.error('Request timeout. Please try again.');
      console.error('Timeout Error:', error);
    }
    // Handle 401 unauthorized
    else if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      toast.error('Session expired. Please login again.');
      window.location.href = '/login';
    }
    // Handle 500 server errors
    else if (error.response?.status === 500) {
      toast.error('Server error. Please try again later.');
      console.error('Server Error:', error);
    }
    // Handle other errors
    else if (error.response?.status >= 400) {
      const message = error.response?.data?.message || 'An error occurred';
      toast.error(message);
      console.error('API Error:', error);
    }
    // Handle unknown errors
    else {
      toast.error('An unexpected error occurred.');
      console.error('Unknown Error:', error);
    }
    return Promise.reject(error);
  }
);

export default api;
