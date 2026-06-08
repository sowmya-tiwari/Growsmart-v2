import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for error handling
api.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`);
    return config;
  },
  (error) => {
    console.error('Request error:', error.message || error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    // Log successful responses
    if (response.config && response.config.url) {
      const method = response.config.method?.toUpperCase() || 'GET';
      const url = response.config.url;
      console.log(`${method} request to ${url} successful`);
    }
    
    return response;
  },
  (error) => {
    console.error('Response error:', error.message || error);
    
    // Handle different types of errors
    if (error.response) {
      const status = error.response.status;
      const message = error.response.data?.message || error.message;
      
      if (status === 401) {
        console.error('Authentication error:', message);
      } else if (status === 403) {
        console.error('Authorization error:', message);
      } else if (status === 404) {
        console.error('Not found:', message);
      } else if (status === 429) {
        console.error('Rate limited:', message);
        // NO RETRY - Just log and continue
        console.log('Rate limit reached, continuing without retry');
      } else if (status >= 500) {
        console.error('Server error:', message);
      }
    } else if (error.request) {
      console.error('Network error:', error.message);
    } else {
      console.error('Unknown error:', error.message);
    }
    
    return Promise.reject(error);
  }
);

// Fund API services
export const fundAPI = {
  // Get all funds with advanced caching
  getFunds: (params = {}) => api.get('/advanced/mutual-funds', { params }),
  
  // Get fund by ID
  getFundById: (id) => api.get(`/funds/${id}`),
  
  // Get top performing funds
  getTopFunds: (params = {}) => api.get('/advanced/top-performers', { params }),
  
  // Get categories
  getCategories: () => api.get('/advanced/categories'),
  
  // Get categories summary (legacy)
  getCategoriesSummary: () => api.get('/advanced/categories'),
  
  // Get fund houses
  getFundHouses: () => api.get('/advanced/fund-houses'),
  
  // Get market statistics
  getMarketStats: () => api.get('/advanced/market-stats'),
  
  // Search funds
  searchFunds: (query) => api.get('/advanced/mutual-funds', { params: { search: query } }),
  
  // Compare funds
  compareFunds: (fundIds) => api.post('/advanced/compare-funds', { fundIds }),
  
  // Test database connection
  testDatabase: () => api.get('/advanced/test-db'),
  
  // Get fund performance
  getFundPerformance: (id, period = '1Y') => 
    api.get(`/funds/${id}/performance`, { params: { period } }),
};

// Recommendation API services
export const recommendationAPI = {
  // Get personalized recommendations
  getRecommendations: (userProfile) => 
    api.post('/recommendations', userProfile),
  
  // Save user profile
  saveProfile: (profile) => api.post('/recommendations/profile', profile),
  
  // Get user profile
  getProfile: (userId) => api.get(`/recommendations/profile/${userId}`),
  
  // Add to watchlist
  addToWatchlist: (userId, fundId) => api.post('/recommendations/watchlist', { userId, fundId }),
  
  // Remove from watchlist
  removeFromWatchlist: (userId, fundId) => api.delete('/recommendations/watchlist', { data: { userId, fundId } }),
};

// SIP Calculator API services
export const sipAPI = {
  // Calculate SIP returns
  calculateSIP: (data) => api.post('/sip/calculate', data),
  
  // Calculate lumpsum returns
  calculateLumpsum: (data) => api.post('/sip/lumpsum', data),
  
  // Calculate target amount
  calculateTarget: (data) => api.post('/sip/target', data),
  
  // Compare investments
  compareInvestments: (scenarios) => api.post('/sip/compare', { scenarios }),
};

// Prediction API services
export const predictionAPI = {
  // Predict NAV
  predictNAV: (fundId, predictionPeriod = 12) => 
    api.post('/predictions/nav', { fundId, predictionPeriod }),
  
  // Predict returns
  predictReturns: (fundId, timeHorizon = 12) => 
    api.post('/predictions/returns', { fundId, timeHorizon }),
  
  // Batch predictions
  batchPredict: (fundIds, predictionPeriod = 12) => 
    api.post('/predictions/batch', { fundIds, predictionPeriod }),
};

// Alerts API services
export const alertAPI = {
  // Get alerts
  getAlerts: (params = {}) => api.get('/alerts', { params }),
  
  // Create alert
  createAlert: (alert) => api.post('/alerts', alert),
  
  // Update alert
  updateAlert: (alertId, updates) => api.put(`/alerts/${alertId}`, updates),
  
  // Delete alert
  deleteAlert: (alertId) => api.delete(`/alerts/${alertId}`),
  
  // Mark as read
  markAsRead: (alertId) => api.put(`/alerts/${alertId}/read`),
  
  // Mark multiple as read
  markMultipleAsRead: (alertIds) => api.put('/alerts/mark-read', { alertIds }),
};

// Chat API services
export const chatAPI = {
  // Process chat message with OpenRouter AI
  sendMessage: (message, userId, options = {}) => {
    const payload = { message, userId, ...options };
    return api.post('/chat', payload);
  },
  
  // Get AI service status
  getStatus: () => api.get('/chat/status'),
  
  // Check AI availability
  checkAIStatus: async () => {
    try {
      const response = await api.get('/chat/status');
      return response.data;
    } catch (error) {
      return { available: false, provider: 'rules' };
    }
  }
};

// Cache management API
export const cacheAPI = {
  // Clear cache
  clearCache: (key = null) => api.post('/advanced/cache/clear', { key }),
  
  // Get cache stats
  getStats: () => api.get('/advanced/cache/stats'),
};

// Utility functions
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatPercentage = (value) => {
  if (value === undefined || value === null || isNaN(value)) {
    return 'N/A';
  }
  return `${parseFloat(value).toFixed(2)}%`;
};

export const formatNumber = (value) => {
  return new Intl.NumberFormat('en-IN').format(value);
};

export const getRiskColor = (riskLevel) => {
  switch (riskLevel?.toLowerCase()) {
    case 'low':
      return 'text-green-600 bg-green-100';
    case 'medium':
      return 'text-yellow-600 bg-yellow-100';
    case 'high':
      return 'text-red-600 bg-red-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
};

export const getReturnColor = (returnValue) => {
  if (returnValue > 12) return 'text-green-600';
  if (returnValue > 8) return 'text-yellow-600';
  if (returnValue > 0) return 'text-orange-600';
  return 'text-red-600';
};

export const getSeverityColor = (severity) => {
  switch (severity?.toLowerCase()) {
    case 'critical':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'high':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'medium':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'low':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
};

// Portfolio API calls
export const portfolioAPI = {
  optimizePortfolio: async (portfolioData) => {
    const response = await api.post('/portfolio/optimize', portfolioData);
    return response.data;
  },

  savePortfolio: async (portfolioData) => {
    const response = await api.post('/portfolio/save', portfolioData);
    return response.data;
  },

  getUserPortfolios: async (userId) => {
    const response = await api.get(`/portfolio/user/${userId}`);
    return response.data;
  },

  rebalancePortfolio: async (userId, portfolioId, targetAllocations) => {
    const response = await api.put(`/portfolio/rebalance/${userId}/${portfolioId}`, targetAllocations);
    return response.data;
  }
};

// AMFI API services
export const amfiAPI = {
  // Get all AMFI funds
  getAMFIFunds: (params = {}) => api.get('/amfi/funds', { params }),
  
  // Get AMFI fund by code
  getAMFIFundByCode: (code) => api.get(`/amfi/funds/${code}`),
  
  // Get AMFI statistics
  getAMFIStats: () => api.get('/amfi/stats'),
  
  // Get AMFI categories
  getAMFICategories: () => api.get('/amfi/categories'),
  
  // Get AMFI fund houses
  getAMFIFundHouses: () => api.get('/amfi/fund-houses'),
  
  // Search AMFI funds
  searchAMFIFunds: (params = {}) => api.get('/amfi/search', { params })
};

export default api;
