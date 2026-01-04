const bcrypt = require('bcrypt');
const crypto = require('crypto');
const db = require('../config/database');

class OTP {
  constructor(otpData) {
    this.id = otpData.id;
    this.email = otpData.email;
    this.code = otpData.code;
    this.type = otpData.type || 'password_reset';
    this.expiresAt = otpData.expires_at;
    this.isUsed = otpData.is_used;
    this.createdAt = otpData.created_at;
  }

  // Generate a 4-digit OTP code
  static generateOTPCode() {
    return crypto.randomInt(1000, 9999).toString();
  }

  static async create(email, codeOrMinutes = 15, type = 'password_reset') {
    try {
      let code, expirationMinutes;
      
      // Handle different parameter formats
      if (typeof codeOrMinutes === 'string') {
        // Custom code provided
        code = codeOrMinutes;
        expirationMinutes = 10; // Default 10 minutes for custom codes
      } else {
        // Generate code, codeOrMinutes is expiration time
        code = this.generateOTPCode();
        expirationMinutes = codeOrMinutes;
      }
      
      // Hash the OTP code for storage
      const saltRounds = 10;
      const hashedCode = await bcrypt.hash(code, saltRounds);
      
      // Calculate expiration time
      const expiresAt = new Date();
      expiresAt.setMinutes(expiresAt.getMinutes() + expirationMinutes);
      
      // Clean up any existing unused OTPs for this email and type
      await this.cleanupByEmailAndType(email, type);
      
      // Insert new OTP
      const result = await db.pool.query(`
        INSERT INTO otps (email, code, type, expires_at, is_used, created_at)
        VALUES ($1, $2, $3, $4, false, CURRENT_TIMESTAMP)
        RETURNING *
      `, [email, hashedCode, type, expiresAt]);
      
      const otp = new OTP(result.rows[0]);
      
      // Return both the OTP object and the plain code (for sending via email)
      return {
        otp,
        plainCode: code
      };
    } catch (error) {
      console.error('Error creating OTP:', error);
      throw error;
    }
  }

  static async findValidByEmail(email, type = 'password_reset') {
    try {
      const result = await db.pool.query(`
        SELECT * FROM otps 
        WHERE email = $1 
        AND type = $2
        AND is_used = false 
        AND expires_at > CURRENT_TIMESTAMP
        ORDER BY created_at DESC
        LIMIT 1
      `, [email, type]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new OTP(result.rows[0]);
    } catch (error) {
      console.error('Error finding valid OTP:', error);
      throw error;
    }
  }

  static async checkValid(email, plainCode, type = 'password_reset') {
    try {
      // Validate inputs
      if (!email || !plainCode) {
        console.log(`❌ Invalid inputs - email: ${email}, plainCode: ${plainCode}`);
        return false;
      }

      // Find valid OTP for email and type
      const otp = await this.findValidByEmail(email, type);
      
      if (!otp) {
        console.log(`❌ No valid OTP found for email: ${email}, type: ${type}`);
        return false;
      }
      
      // Validate that we have the stored code
      if (!otp.code) {
        console.log(`❌ No stored code found for OTP`);
        return false;
      }
      
      // Verify the code without marking as used
      const isValidCode = await bcrypt.compare(plainCode, otp.code);
      
      return isValidCode;
    } catch (error) {
      console.error('Error checking OTP validity:', error);
      return false; // Return false instead of throwing to prevent crashes
    }
  }

  static async verify(email, plainCode, type = 'password_reset') {
    try {
      // Validate inputs
      if (!email || !plainCode) {
        console.log(`❌ Invalid inputs for verify - email: ${email}, plainCode: ${plainCode}`);
        return false;
      }

      // Find valid OTP for email and type
      const otp = await this.findValidByEmail(email, type);
      
      if (!otp) {
        console.log(`❌ No valid OTP found for verify - email: ${email}, type: ${type}`);
        return false;
      }
      
      // Validate that we have the stored code
      if (!otp.code) {
        console.log(`❌ No stored code found for verify`);
        return false;
      }
      
      // Verify the code
      const isValidCode = await bcrypt.compare(plainCode, otp.code);
      
      if (!isValidCode) {
        return false;
      }
      
      // Mark OTP as used
      await db.pool.query(
        'UPDATE otps SET is_used = true WHERE id = $1',
        [otp.id]
      );
      
      return true;
    } catch (error) {
      console.error('Error verifying OTP:', error);
      return false; // Return false instead of throwing to prevent crashes
    }
  }

  static async cleanupByEmail(email) {
    try {
      // Remove all unused OTPs for this email
      await db.pool.query(
        'DELETE FROM otps WHERE email = $1 AND is_used = false',
        [email]
      );
    } catch (error) {
      console.error('Error cleaning up OTPs by email:', error);
      throw error;
    }
  }

  static async cleanupByEmailAndType(email, type) {
    try {
      // Remove all unused OTPs for this email and type
      await db.pool.query(
        'DELETE FROM otps WHERE email = $1 AND type = $2 AND is_used = false',
        [email, type]
      );
    } catch (error) {
      console.error('Error cleaning up OTPs by email and type:', error);
      throw error;
    }
  }

  static async deleteByEmail(email, type = 'password_reset') {
    try {
      // Remove all OTPs for this email and type
      await db.pool.query(
        'DELETE FROM otps WHERE email = $1 AND type = $2',
        [email, type]
      );
    } catch (error) {
      console.error('Error deleting OTPs by email and type:', error);
      throw error;
    }
  }

  static async cleanupExpired() {
    try {
      // Remove all expired OTPs
      const result = await db.pool.query(
        'DELETE FROM otps WHERE expires_at < CURRENT_TIMESTAMP'
      );
      
      console.log(`Cleaned up ${result.rowCount} expired OTPs`);
      return result.rowCount;
    } catch (error) {
      console.error('Error cleaning up expired OTPs:', error);
      throw error;
    }
  }

  // Check if OTP is still valid
  isValid() {
    return !this.isUsed && new Date() < new Date(this.expiresAt);
  }

  // Get remaining time in minutes
  getRemainingMinutes() {
    if (!this.isValid()) {
      return 0;
    }
    
    const now = new Date();
    const expires = new Date(this.expiresAt);
    const diffMs = expires - now;
    return Math.ceil(diffMs / (1000 * 60));
  }
}

module.exports = OTP;