import { fundAPI, alertAPI, recommendationAPI } from './api';
import dataCache from './dataCache';

class EnhancedAPIService {
  constructor() {
    this.retryAttempts = 3;
    this.retryDelay = 1000; // 1 second
  }

  // Retry logic with exponential backoff
  async retryWithBackoff(fn, attempts = this.retryAttempts) {
    try {
      return await fn();
    } catch (error) {
      if (attempts === 1) {
        throw error;
      }
      
      const delay = this.retryDelay * (this.retryAttempts - attempts + 1);
      await new Promise(resolve => setTimeout(resolve, delay));
      return this.retryWithBackoff(fn, attempts - 1);
    }
  }

  // Enhanced getFunds with caching
  async getFunds(params = {}) {
    const cacheKey = `funds_${JSON.stringify(params)}`;
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => fundAPI.getFunds(params)),
      5 * 60 * 1000 // 5 minutes cache
    );
  }

  // Enhanced getFundById with caching
  async getFundById(id) {
    const cacheKey = `fund_${id}`;
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => fundAPI.getFundById(id)),
      2 * 60 * 1000 // 2 minutes cache
    );
  }

  // Enhanced getTopFunds with caching
  async getTopFunds(params = {}) {
    const cacheKey = `topFunds_${JSON.stringify(params)}`;
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => fundAPI.getTopFunds(params)),
      3 * 60 * 1000 // 3 minutes cache
    );
  }

  // Enhanced getCategories with caching
  async getCategories() {
    const cacheKey = 'categories';
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => fundAPI.getCategories()),
      10 * 60 * 1000 // 10 minutes cache
    );
  }

  // Enhanced getMarketStats with caching
  async getMarketStats() {
    const cacheKey = 'marketStats';
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => fundAPI.getMarketStats()),
      2 * 60 * 1000 // 2 minutes cache
    );
  }

  // Enhanced compareFunds (no caching for real-time data)
  async compareFunds(fundIds) {
    return await this.retryWithBackoff(() => fundAPI.compareFunds(fundIds));
  }

  // Enhanced getAlerts with caching
  async getAlerts(params = {}) {
    const cacheKey = `alerts_${JSON.stringify(params)}`;
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => alertAPI.getAlerts(params)),
      1 * 60 * 1000 // 1 minute cache
    );
  }

  // Enhanced getRecommendations with caching
  async getRecommendations(userProfile) {
    const cacheKey = `recommendations_${JSON.stringify(userProfile)}`;
    
    return await dataCache.getOrFetch(
      cacheKey,
      () => this.retryWithBackoff(() => recommendationAPI.getRecommendations(userProfile)),
      15 * 60 * 1000 // 15 minutes cache
    );
  }

  // Test database connection (no caching)
  async testDatabase() {
    return await this.retryWithBackoff(() => fundAPI.testDatabase());
  }

  // Batch multiple API calls
  async batchRequests(requests) {
    const results = await Promise.allSettled(
      requests.map(request => 
        this.retryWithBackoff(() => request())
      )
    );

    return results.map((result, index) => ({
      index,
      status: result.status,
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason : null
    }));
  }

  // Clear cache for specific type
  clearCache(type = null) {
    if (type) {
      // Clear specific type of cache entries
      for (const key of dataCache.cache.keys()) {
        if (key.startsWith(type)) {
          dataCache.delete(key);
        }
      }
    } else {
      // Clear all cache
      dataCache.clear();
    }
  }

  // Get cache statistics
  getCacheStats() {
    return dataCache.getStats();
  }

  // Preload common data
  async preloadCommonData() {
    try {
      const requests = [
        () => this.getCategories(),
        () => this.getMarketStats(),
        () => this.getTopFunds({ limit: 10 })
      ];

      await this.batchRequests(requests);
      console.log('✅ Common data preloaded successfully');
    } catch (error) {
      console.warn('⚠️ Failed to preload common data:', error);
    }
  }
}

// Create singleton instance
const enhancedAPI = new EnhancedAPIService();

export default enhancedAPI;
