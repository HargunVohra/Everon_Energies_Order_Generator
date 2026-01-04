const JWTUtils = require('../utils/jwt');
const User = require('../models/User');

// Middleware to verify JWT token and attach user to request
const verifyToken = async (req, res, next) => {
  try {
    // Extract token from request
    const token = JWTUtils.extractTokenFromRequest(req);
    
    if (!token) {
      req.user = null;
      return next();
    }

    // Check if token is malformed (empty, null, or invalid format)
    if (typeof token !== 'string' || token.trim() === '' || token === 'null' || token === 'undefined') {
      // console.log('🚫 Malformed token detected, clearing cookie');
      JWTUtils.clearTokenCookie(res);
      req.user = null;
      return next();
    }

    // Validate session
    const sessionData = await JWTUtils.validateSession(token);
    
    if (!sessionData) {
      // Invalid or expired token - clear cookie
      JWTUtils.clearTokenCookie(res);
      req.user = null;
      return next();
    }

    // Get user data
    const user = await User.findById(sessionData.userId);
    
    if (!user) {
      // User not found - clear cookie
      JWTUtils.clearTokenCookie(res);
      req.user = null;
      return next();
    }

    req.user = user;
    //   role: user.role,
    //   email: user.email
    // });

    // Attach user and session to request
    req.user = user;
    req.session = sessionData.session;
    req.token = token;
    
    next();
  } catch (error) {
    console.error('Error in verifyToken middleware:', error);
    
    // Clear potentially invalid cookie
    JWTUtils.clearTokenCookie(res);
    req.user = null;
    
    next();
  }
};

// Middleware to require authentication
const requireAuth = (req, res, next) => {
  // Ensure verifyToken has run first
  if (req.user === undefined) {
    return res.status(500).json({
      success: false,
      message: 'Authentication middleware not properly configured',
      code: 'MIDDLEWARE_ERROR'
    });
  }

  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTHENTICATION_REQUIRED'
    });
  }

  next();
};

// Middleware to require admin role
const requireAdmin = (req, res, next) => {
  // Ensure authentication has been checked
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      code: 'AUTHENTICATION_REQUIRED'
    });
  }

  if (req.user.role !== 'admin' && req.user.role !== 'Admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required',
      code: 'ADMIN_ACCESS_REQUIRED'
    });
  }

  next();
};

// Middleware to require specific roles
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'AUTHENTICATION_REQUIRED'
      });
    }

    // Case-insensitive role comparison
    const userRole = req.user.role?.toLowerCase();
    const normalizedAllowedRoles = allowedRoles.map(role => role.toLowerCase());

    if (!normalizedAllowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
        code: 'INSUFFICIENT_PERMISSIONS'
      });
    }

    next();
  };
};

// Middleware to check if user is authenticated (but don't require it)
const optionalAuth = verifyToken;

// Middleware to prevent authenticated users from accessing public routes
const requireGuest = (req, res, next) => {
  // Only block if user is actually authenticated with valid session
  if (req.user && req.session) {
    // console.log('❌ requireGuest blocking authenticated user');
    return res.status(403).json({
      success: false,
      message: 'Already authenticated',
      code: 'ALREADY_AUTHENTICATED',
      redirectTo: '/dashboard'
    });
  }

  next();
};

module.exports = {
  verifyToken,
  requireAuth,
  requireAdmin,
  requireRole,
  optionalAuth,
  requireGuest
};