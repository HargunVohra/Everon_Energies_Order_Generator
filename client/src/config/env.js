// Environment configuration
// Change these values to configure the application for different environments

// FOR DEVELOPMENT (default):
const config = {
  API_BASE_URL: 'http://localhost:8000/api',
  SERVER_URL: 'http://localhost:8000',
  CLIENT_URL: 'http://localhost:3000',
  NODE_ENV: 'development'
};

// FOR PRODUCTION: 
// Uncomment and modify the values below, then comment out the development config above
/*
const config = {
  API_BASE_URL: 'https://yourdomain.com/api',
  SERVER_URL: 'https://yourdomain.com',
  CLIENT_URL: 'https://yourdomain.com',
  NODE_ENV: 'production'
};
*/

// FOR CUSTOM PORTS/DOMAINS:
// Uncomment and modify the values below, then comment out the development config above
/*
const config = {
  API_BASE_URL: 'http://yourserver:5000/api',
  SERVER_URL: 'http://yourserver:5000',
  CLIENT_URL: 'http://yourclient:4000',
  NODE_ENV: 'development'
};
*/

export default config;