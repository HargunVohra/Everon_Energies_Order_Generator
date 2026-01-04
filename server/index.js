// Load environment variables FIRST before any other requires
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

// Validate all required environment variables
const { validateEnvironmentVariables } = require('./config/validateEnv');
validateEnvironmentVariables();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const { pool } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 8000;

// Security middleware
app.use(helmet());

// Rate limiting - DISABLED for development to prevent 429 errors
// const limiter = rateLimit({
//   windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
//   max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
//   message: {
//     success: false,
//     message: 'Too many requests from this IP, please try again later.',
//     code: 'RATE_LIMIT_EXCEEDED'
//   }
// });
// app.use(limiter);

// Bulletproof CORS setup using the standard cors package
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Get allowed origins from environment variable, fallback to defaults
    const frontendUrls = process.env.FRONTEND_URL ? 
      process.env.FRONTEND_URL.split(',').map(url => url.trim()) : 
      [];
    
    const allowedOrigins = [
      ...frontendUrls
    ];
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // For development, allow any origin if no specific origins are configured
    if (allowedOrigins.length === 0) {
      return callback(null, true);
    }
    
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'Cookie', 'Set-Cookie', 'X-Auth-Check'],
  exposedHeaders: ['Set-Cookie'],
  optionsSuccessStatus: 200 // Some legacy browsers choke on 204
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Cookie parsing middleware
app.use(cookieParser());

// Global error handler to prevent crashes
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  if (!res.headersSent) {
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error',
      code: err.code || 'INTERNAL_ERROR'
    });
  }
});

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    const dbResult = await pool.query('SELECT 1 as test');
    res.json({ 
      success: true, 
      message: 'Server is running',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Health check database error:', error);
    res.status(503).json({ 
      success: false, 
      message: 'Server is running but database is unavailable',
      database: 'disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

// Wrap all routes in try-catch to prevent crashes
const safeRoute = (routeHandler) => {
  return async (req, res, next) => {
    try {
      await routeHandler(req, res, next);
    } catch (error) {
      console.error('Route error:', error);
      
      if (!res.headersSent) {
        res.status(500).json({
          success: false,
          message: 'Internal server error',
          code: 'ROUTE_ERROR'
        });
      }
    }
  };
};

// API routes with proper middleware chain
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/dashboard', require('./routes/dashboard'));

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    code: 'NOT_FOUND'
  });
});

// Prevent process crashes - but don't restart automatically
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  // Log but don't crash - let the application continue
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  // Log but don't crash - let the application continue
});

// Start server with proper configuration
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT} - ${process.env.BACKEND_URL}`);
});

// Optimize server settings
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

module.exports = app;