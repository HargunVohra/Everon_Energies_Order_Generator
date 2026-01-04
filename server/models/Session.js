const crypto = require('crypto');
const db = require('../config/database');

class Session {
  constructor(sessionData) {
    this.id = sessionData.id;
    this.userId = sessionData.user_id;
    this.tokenHash = sessionData.token_hash;
    this.expiresAt = sessionData.expires_at;
    this.createdAt = sessionData.created_at;
    this.ipAddress = sessionData.ip_address;
    this.userAgent = sessionData.user_agent;
  }

  static async create(userId, token, expirationHours = 24, ipAddress = null, userAgent = null) {
    try {
      // Hash the token for storage
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      
      // Calculate expiration time
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + expirationHours);
      
      // Insert new session
      const result = await db.pool.query(`
        INSERT INTO sessions (user_id, token_hash, expires_at, created_at, ip_address, user_agent)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP, $4, $5)
        RETURNING *
      `, [userId, tokenHash, expiresAt, ipAddress, userAgent]);
      
      return new Session(result.rows[0]);
    } catch (error) {
      console.error('Error creating session:', error);
      throw error;
    }
  }

  static async findByToken(token) {
    try {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      
      const result = await db.pool.query(`
        SELECT * FROM sessions 
        WHERE token_hash = $1 
        AND expires_at > CURRENT_TIMESTAMP
      `, [tokenHash]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new Session(result.rows[0]);
    } catch (error) {
      console.error('Error finding session by token:', error);
      throw error;
    }
  }

  static async findByUserId(userId) {
    try {
      const result = await db.pool.query(`
        SELECT * FROM sessions 
        WHERE user_id = $1 
        AND expires_at > CURRENT_TIMESTAMP
        ORDER BY created_at DESC
      `, [userId]);
      
      return result.rows.map(row => new Session(row));
    } catch (error) {
      console.error('Error finding sessions by user ID:', error);
      throw error;
    }
  }

  static async deleteByToken(token) {
    try {
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      
      const result = await db.pool.query(
        'DELETE FROM sessions WHERE token_hash = $1',
        [tokenHash]
      );
      
      return result.rowCount > 0;
    } catch (error) {
      console.error('Error deleting session by token:', error);
      throw error;
    }
  }

  static async deleteByUserId(userId) {
    try {
      const result = await db.pool.query(
        'DELETE FROM sessions WHERE user_id = $1',
        [userId]
      );
      
      return result.rowCount;
    } catch (error) {
      console.error('Error deleting sessions by user ID:', error);
      throw error;
    }
  }

  static async deleteByUserIdExcludeToken(userId, excludeToken) {
    try {
      const excludeTokenHash = crypto.createHash('sha256').update(excludeToken).digest('hex');
      
      const result = await db.pool.query(
        'DELETE FROM sessions WHERE user_id = $1 AND token_hash != $2',
        [userId, excludeTokenHash]
      );
      
      return result.rowCount;
    } catch (error) {
      console.error('Error deleting sessions by user ID excluding token:', error);
      throw error;
    }
  }

  static async cleanupExpired() {
    try {
      const result = await db.pool.query(
        'DELETE FROM sessions WHERE expires_at < CURRENT_TIMESTAMP'
      );
      
      console.log(`Cleaned up ${result.rowCount} expired sessions`);
      return result.rowCount;
    } catch (error) {
      console.error('Error cleaning up expired sessions:', error);
      throw error;
    }
  }

  // Check if session is still valid
  isValid() {
    return new Date() < new Date(this.expiresAt);
  }

  // Get remaining time in hours
  getRemainingHours() {
    if (!this.isValid()) {
      return 0;
    }
    
    const now = new Date();
    const expires = new Date(this.expiresAt);
    const diffMs = expires - now;
    return Math.ceil(diffMs / (1000 * 60 * 60));
  }

  // Convert to JSON (exclude sensitive data)
  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      expiresAt: this.expiresAt,
      createdAt: this.createdAt,
      ipAddress: this.ipAddress,
      userAgent: this.userAgent
    };
  }
}

module.exports = Session;