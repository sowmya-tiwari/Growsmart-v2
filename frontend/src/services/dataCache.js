class DataCache {
  constructor() {
    this.cache = new Map();
    this.timestamps = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes
  }

  set(key, data, ttl = this.defaultTTL) {
    this.cache.set(key, data);
    this.timestamps.set(key, Date.now() + ttl);
  }

  get(key) {
    const timestamp = this.timestamps.get(key);
    if (!timestamp || Date.now() > timestamp) {
      this.delete(key);
      return null;
    }
    return this.cache.get(key);
  }

  delete(key) {
    this.cache.delete(key);
    this.timestamps.delete(key);
  }

  clear() {
    this.cache.clear();
    this.timestamps.clear();
  }

  has(key) {
    return this.get(key) !== null;
  }

  size() {
    return this.cache.size;
  }

  // Get cache statistics
  getStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
      memoryUsage: this.estimateMemoryUsage()
    };
  }

  // Estimate memory usage (rough approximation)
  estimateMemoryUsage() {
    let totalSize = 0;
    for (const [key, value] of this.cache) {
      totalSize += JSON.stringify(key).length;
      totalSize += JSON.stringify(value).length;
    }
    return `${(totalSize / 1024).toFixed(2)} KB`;
  }

  // Clean up expired entries
  cleanup() {
    const now = Date.now();
    for (const [key, timestamp] of this.timestamps) {
      if (now > timestamp) {
        this.delete(key);
      }
    }
  }

  // Get or fetch pattern with automatic caching
  async getOrFetch(key, fetchFunction, ttl = this.defaultTTL) {
    // Check cache first
    const cachedData = this.get(key);
    if (cachedData !== null) {
      return cachedData;
    }

    // Fetch fresh data
    try {
      const data = await fetchFunction();
      this.set(key, data, ttl);
      return data;
    } catch (error) {
      // If fetch fails, try to return stale data if available
      const staleData = this.cache.get(key);
      if (staleData) {
        console.warn(`Returning stale data for ${key} due to fetch error:`, error);
        return staleData;
      }
      throw error;
    }
  }
}

// Create singleton instance
const dataCache = new DataCache();

// Auto cleanup every 5 minutes
setInterval(() => {
  dataCache.cleanup();
}, 5 * 60 * 1000);

export default dataCache;
