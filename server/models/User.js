const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/database');

class User {
  constructor(userData) {
    // Map existing database columns to our model
    this.id = userData.userid;
    this.email = userData.email;
    this.username = userData.username;
    this.phoneNumber = userData.phonenumber;
    this.fullName = userData.full_name;
    this.role = userData.role;
    this.isActive = userData.isactive;
    this.createdAt = userData.createdat;
    this.updatedAt = userData.updatedat;
    this.lastLogin = userData.last_login;
    this.photo = userData.photo;
    this.adminCode = userData.admincode;
    this.dealerCode = userData.dealercode;
  }
  
  // Convert to JSON (exclude sensitive data)
  toJSON() {
    return {
      id: this.id,
      email: this.email,
      username: this.username,
      phoneNumber: this.phoneNumber,
      fullName: this.fullName,
      role: this.role,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      lastLogin: this.lastLogin,
      photo: this.photo
    };
  }

  // Static methods for database operations
  static async findByUsername(username) {
    try {
      const result = await db.pool.query(
        'SELECT * FROM users WHERE username = $1 AND isactive = true',
        [username]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error finding user by username:', error);
      throw error;
    }
  }

  static async findByPhoneNumber(phoneNumber) {
    try {
      const result = await db.pool.query(
        'SELECT * FROM users WHERE phonenumber = $1 AND isactive = true',
        [phoneNumber]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error finding user by phone number:', error);
      throw error;
    }
  }

  static async findByEmail(email) {
    try {
      const result = await db.pool.query(
        'SELECT * FROM users WHERE email = $1 AND isactive = true',
        [email]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const result = await db.pool.query(
        'SELECT * FROM users WHERE userid = $1 AND isactive = true',
        [id]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  }

  static async create(userData) {
    try {
      const {
        email,
        password,
        username,
        phoneNumber,
        fullName,
        role = 'dealer'
      } = userData;

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      
      // Generate UUID for user ID
      const userId = uuidv4();
      
      const result = await db.pool.query(`
        INSERT INTO users (
          userid, username, email, phonenumber, full_name, 
          role, password, isactive, createdat, updatedat
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        userId, username, email, phoneNumber, fullName, 
        role, hashedPassword, true
      ]);
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  static async authenticate(emailOrUsername, password) {
    try {
      // Find user by email OR username (regardless of active status)
      const result = await db.pool.query(
        'SELECT * FROM users WHERE (email = $1 OR username = $1)',
        [emailOrUsername]
      );
      
      if (result.rows.length === 0) {
        return { error: 'INVALID_CREDENTIALS' };
      }
      
      const userData = result.rows[0];
      
      // Check if user is blocked/inactive
      if (!userData.isactive) {
        return { error: 'ACCOUNT_BLOCKED' };
      }
      
      // Verify password
      const isValidPassword = await bcrypt.compare(password, userData.password);
      
      if (!isValidPassword) {
        return { error: 'INVALID_CREDENTIALS' };
      }
      
      // Update last login
      await db.pool.query(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE userid = $1',
        [userData.userid]
      );
      
      return new User(userData);
    } catch (error) {
      console.error('Error authenticating user:', error);
      throw error;
    }
  }

  static async updatePassword(userId, newPassword) {
    try {
      const saltRounds = 12;
      const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
      
      const result = await db.pool.query(
        'UPDATE users SET password = $1, updatedat = CURRENT_TIMESTAMP WHERE userid = $2 RETURNING *',
        [hashedPassword, userId]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error updating password:', error);
      throw error;
    }
  }

  static async getAllUsers() {
    try {
      const result = await db.pool.query(
        'SELECT * FROM users WHERE isactive = true ORDER BY createdat DESC'
      );
      
      return result.rows.map(row => new User(row));
    } catch (error) {
      console.error('Error getting all users:', error);
      throw error;
    }
  }

  static async updateUser(userId, updateData) {
    try {
      const allowedFields = ['username', 'email', 'phonenumber', 'full_name', 'role'];
      const updates = [];
      const values = [];
      let paramCount = 1;

      // Build dynamic update query
      for (const [key, value] of Object.entries(updateData)) {
        if (allowedFields.includes(key) && value !== undefined) {
          updates.push(`${key} = $${paramCount}`);
          values.push(value);
          paramCount++;
        }
      }

      if (updates.length === 0) {
        throw new Error('No valid fields to update');
      }

      updates.push(`updatedat = CURRENT_TIMESTAMP`);
      values.push(userId);

      const query = `
        UPDATE users 
        SET ${updates.join(', ')} 
        WHERE userid = $${paramCount} 
        RETURNING *
      `;

      const result = await db.pool.query(query, values);
      
      if (result.rows.length === 0) {
        console.log('❌ No rows returned from update');
        return null;
      }
      
      const updatedUser = new User(result.rows[0]);
      return updatedUser;
    } catch (error) {
      console.error('❌ Error updating user:', error);
      throw error;
    }
  }

  static async deactivateUser(userId) {
    try {
      const result = await db.pool.query(
        'UPDATE users SET isactive = false, updatedat = CURRENT_TIMESTAMP WHERE userid = $1 RETURNING *',
        [userId]
      );
      
      if (result.rows.length === 0) {
        return null;
      }
      
      return new User(result.rows[0]);
    } catch (error) {
      console.error('Error deactivating user:', error);
      throw error;
    }
  }

  static async isFirstUser() {
    try {
      const result = await db.pool.query('SELECT COUNT(*) as count FROM users WHERE isactive = true');
      return parseInt(result.rows[0].count) === 0;
    } catch (error) {
      console.error('Error checking if first user:', error);
      throw error;
    }
  }
}

module.exports = User;