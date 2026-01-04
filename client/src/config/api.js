// API Configuration - Bulletproof setup
import config from './env';

const API_CONFIG = {
  // Use relative URLs when possible (works with webpack proxy)
  // Fall back to absolute URLs if proxy fails
  BASE_URL: config.NODE_ENV === 'development' ? '/api' : config.API_BASE_URL,
  TIMEOUT: 15000, // 15 seconds
  
  // Default headers for all requests
  DEFAULT_HEADERS: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  
  // Default fetch options
  DEFAULT_OPTIONS: {
    credentials: 'include', // Always include cookies
    mode: 'cors',
    cache: 'no-cache',
  }
};

// Enhanced fetch wrapper with automatic fallback
export const apiRequest = async (endpoint, options = {}) => {
  const url = `${API_CONFIG.BASE_URL}${endpoint}`;
  
  const config = {
    ...API_CONFIG.DEFAULT_OPTIONS,
    ...options,
    headers: {
      ...API_CONFIG.DEFAULT_HEADERS,
      ...options.headers,
    },
  };

  let lastError;
  
  // Try the request up to 3 times with different approaches
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      // Only log for order placement requests to reduce spam
      if (endpoint.includes('/orders/place')) {
        // console.log(`🌐 API Request (attempt ${attempt}): ${config.method || 'GET'} ${url}`);
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.TIMEOUT);
      
      // For first attempt, try with proxy (relative URL)
      // For subsequent attempts, try direct connection (absolute URL)
      let requestUrl = url;
      if (attempt === 2 && url.startsWith('/api')) {
        requestUrl = `${config.SERVER_URL}${url}`;
        if (endpoint.includes('/orders/place')) {
          // console.log(`🔄 Fallback to direct URL: ${requestUrl}`);
        }
      }
      
      const response = await fetch(requestUrl, {
        ...config,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      // Handle different response types
      let data;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = { success: false, message: 'Invalid response format' };
      }
      
      // For client errors (4xx), treat them as successful responses with error data
      // This prevents additional error handling for expected validation failures
      if (response.status >= 400 && response.status < 500) {
        // Don't log client errors to console - they're handled by UI
        return data;
      }
      
      if (!response.ok) {
        // Only log server errors (5xx) or unexpected errors
        if (response.status >= 500) {
          // console.error(`❌ Server Error: ${config.method || 'GET'} ${requestUrl} - ${response.status}`, data);
        }
        return data;
      }
      
      if (endpoint.includes('/orders/place')) {
        // console.log(`✅ API Success: ${config.method || 'GET'} ${requestUrl}`);
      }
      return data;
      
    } catch (error) {
      lastError = error;
      if (endpoint.includes('/orders/place')) {
        // console.error(`❌ API Error (attempt ${attempt}): ${config.method || 'GET'} ${url}`, error.message);
      }
      
      if (error.name === 'AbortError') {
        // console.log('Request timed out');
      }
      
      // If it's a network error and we have more attempts, wait a bit and retry
      if (attempt < 3) {
        const delay = attempt * 1000; // Increasing delay: 1s, 2s
        if (endpoint.includes('/orders/place')) {
          // console.log(`🔄 Retrying in ${delay}ms...`);
        }
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      break;
    }
  }
  
  throw lastError || new Error('All retry attempts failed');
};

export default API_CONFIG;