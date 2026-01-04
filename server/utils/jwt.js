const jwt = require('jsonwebtoken');
const Session = require('../models/Session');

class JWTUtils {
  static generateToken(payload, expiresIn = null) {
    try {
      const options = {};
      
      if (expiresIn) {
        options.expiresIn = expiresIn;
      } else {
        options.expiresIn = process.env.JWT_EXPIRES_IN || '24h';
      }
      
      return jwt.sign(payload, process.env.JWT_SECRET, options);
    } catch (error) {
      console.error('Error generating JWT token:', error);
      throw error;
    }
  }

  static verifyToken(token) {
    try {
      return jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      console.error('Error verifying JWT token:', error);
      throw error;
    }
  }

  static decodeToken(token) {
    try {
      return jwt.decode(token);
    } catch (error) {
      console.error('Error decoding JWT token:', error);
      throw error;
    }
  }

  static async createUserSession(user, ipAddress = null, userAgent = null) {
    try {
      // Create JWT payload
      const payload = {
        userId: user.id,
        email: user.email,
        role: user.role,
        iat: Math.floor(Date.now() / 1000)
      };

      // Generate JWT token
      const token = this.generateToken(payload);

      // Store session in database
      const session = await Session.create(
        user.id,
        token,
        24, // 24 hours expiration
        ipAddress,
        userAgent
      );

      return {
        token,
        session,
        user: user.toJSON()
      };
    } catch (error) {
      console.error('Error creating user session:', error);
      throw error;
    }
  }

  static async validateSession(token) {
    try {
      // Verify JWT token
      const decoded = this.verifyToken(token);

      // Check if session exists in database
      const session = await Session.findByToken(token);
      
      if (!session || !session.isValid()) {
        return null;
      }

      return {
        decoded,
        session,
        userId: decoded.userId
      };
    } catch (error) {
      // Token is invalid or expired
      return null;
    }
  }

  static async destroySession(token) {
    try {
      // Remove session from database
      const deleted = await Session.deleteByToken(token);
      return deleted;
    } catch (error) {
      console.error('Error destroying session:', error);
      throw error;
    }
  }

  static async destroyAllUserSessions(userId, excludeToken = null) {
    try {
      if (excludeToken) {
        // Remove all sessions for user except the current one
        const deletedCount = await Session.deleteByUserIdExcludeToken(userId, excludeToken);
        return deletedCount;
      } else {
        // Remove all sessions for user
        const deletedCount = await Session.deleteByUserId(userId);
        return deletedCount;
      }
    } catch (error) {
      console.error('Error destroying all user sessions:', error);
      throw error;
    }
  }

  static async refreshToken(oldToken) {
    try {
      // Validate current session
      const sessionData = await this.validateSession(oldToken);
      
      if (!sessionData) {
        return null;
      }

      // Get user data
      const User = require('../models/User');
      const user = await User.findById(sessionData.userId);
      
      if (!user) {
        return null;
      }

      // Destroy old session
      await this.destroySession(oldToken);

      // Create new session
      const newSessionData = await this.createUserSession(
        user,
        sessionData.session.ipAddress,
        sessionData.session.userAgent
      );

      return newSessionData;
    } catch (error) {
      console.error('Error refreshing token:', error);
      throw error;
    }
  }

  // Extract token from request headers or cookies
  static extractTokenFromRequest(req) {
    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Check cookies
    if (req.cookies && req.cookies.authToken) {
      return req.cookies.authToken;
    }

    return null;
  }

  // Set secure HTTP-only cookie
  static setTokenCookie(res, token, maxAge = 24 * 60 * 60 * 1000) { // 24 hours default
    const isProduction = process.env.NODE_ENV === 'production';
    
    res.cookie('authToken', token, {
      httpOnly: true, // Prevent XSS attacks
      secure: isProduction, // HTTPS only in production
      sameSite: 'strict', // CSRF protection
      maxAge: maxAge,
      path: '/'
    });
  }

  // Clear authentication cookie
  static clearTokenCookie(res) {
    res.clearCookie('authToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/'
    });
  }
}

module.exports = JWTUtils;