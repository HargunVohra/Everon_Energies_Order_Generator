const { Pool } = require('pg');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  // Connection pool settings
  max: 10, // Maximum number of clients in the pool
  min: 2, // Minimum number of clients in the pool
  idleTimeoutMillis: 10000, // How long a client is allowed to remain idle
  connectionTimeoutMillis: 5000, // How long to wait when connecting a client
  acquireTimeoutMillis: 5000, // How long to wait for a connection from the pool
  statement_timeout: 10000, // How long to wait for a query to complete
  query_timeout: 10000, // How long to wait for a query to complete
};

// Create connection pool
const pool = new Pool(dbConfig);

// Handle pool errors
pool.on('error', (err, client) => {
  console.error('Unexpected error on idle client', err);
  console.error('Pool stats:', {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount
  });
});

// Handle pool connection events (commented out to reduce noise)
// pool.on('connect', (client) => {
//   console.log('New client connected to database');
// });

// Pool monitoring is disabled to reduce console noise
// You can enable it for debugging by uncommenting the code below:
// setInterval(() => {
//   console.log('Database pool stats:', {
//     totalCount: pool.totalCount,
//     idleCount: pool.idleCount,
//     waitingCount: pool.waitingCount
//   });
// }, 300000); // Every 5 minutes

// Test database connection with timeout
const testConnection = async () => {
  try {
    // Add timeout to connection test
    const connectionPromise = pool.connect();
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Database connection timeout')), 10000)
    );
    
    const client = await Promise.race([connectionPromise, timeoutPromise]);
    console.log('🚀 Server running on port 8000 - Database connected successfully');
    client.release();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    // Don't exit the process, just log the error and continue
    console.log('Server will continue running without database connection');
  }
};

// Initialize database connection test (non-blocking)
testConnection().catch(err => {
  // Silent error handling
});

// Wrapper for database queries with better error handling
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    // Only log slow queries (> 2000ms)
    if (duration > 2000) {
      console.log('Slow query detected', { text: text.substring(0, 100), duration, rows: result.rowCount });
    }
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    console.error('Query error', { text: text.substring(0, 100), duration, error: error.message });
    throw error;
  }
};

// Wrapper for getting a client with timeout
const getClient = async () => {
  try {
    const client = await pool.connect();
    return client;
  } catch (error) {
    console.error('Failed to get database client:', error.message);
    throw error;
  }
};

module.exports = {
  pool,
  query,
  getClient
};