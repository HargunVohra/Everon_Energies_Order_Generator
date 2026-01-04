const express = require('express');
const router = express.Router();
const User = require('../models/User');
const EmailService = require('../services/emailService');
const { verifyToken, requireAuth, requireAdmin } = require('../middleware/auth');
const { validateUserCreation, validateUserUpdate } = require('../middleware/validation');
const crypto = require('crypto');

// Apply authentication middleware to all admin routes
router.use(verifyToken);
router.use(requireAuth);
router.use(requireAdmin);

// POST /api/admin/create-user - Create new user
router.post('/create-user', validateUserCreation, async (req, res) => {
  try {
    const { email, fullName, username, phoneNumber, role = 'Dealer' } = req.body;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists',
        code: 'USER_EXISTS'
      });
    }

    // Generate temporary password
    const temporaryPassword = crypto.randomBytes(8).toString('hex');

    // Create user
    const newUser = await User.create({
      email,
      password: temporaryPassword,
      username: username || email.split('@')[0],
      phoneNumber,
      fullName,
      role
    });

    // If user is a dealer, create dealer record
    if (role.toLowerCase() === 'dealer') {
      try {
        const db = require('../config/database');
        
        // Get the next dealer number
        const lastDealerResult = await db.pool.query(`
          SELECT dealercode FROM dealers 
          WHERE dealercode LIKE 'DEALER%' 
          ORDER BY dealercode DESC 
          LIMIT 1
        `);
        
        let dealerNumber = 1;
        if (lastDealerResult.rows.length > 0) {
          const lastCode = lastDealerResult.rows[0].dealercode;
          const lastNumber = parseInt(lastCode.replace('DEALER', ''));
          dealerNumber = lastNumber + 1;
        }
        
        const dealerCode = `DEALER${dealerNumber.toString().padStart(3, '0')}`;
        
        await db.pool.query(`
          INSERT INTO dealers (dealercode, userid)
          VALUES ($1, $2)
        `, [dealerCode, newUser.id]);
        
      } catch (dealerError) {
        console.error('Failed to create dealer record:', dealerError);
        // Don't fail the entire operation, but log the error
      }
    }

    // If user is an admin, create admin record
    if (role.toLowerCase() === 'admin') {
      try {
        const db = require('../config/database');
        
        // Get the next admin number
        const lastAdminResult = await db.pool.query(`
          SELECT admincode FROM admins 
          WHERE admincode LIKE 'ADMIN%' 
          ORDER BY admincode DESC 
          LIMIT 1
        `);
        
        let adminNumber = 1;
        if (lastAdminResult.rows.length > 0) {
          const lastCode = lastAdminResult.rows[0].admincode;
          const lastNumber = parseInt(lastCode.replace('ADMIN', ''));
          adminNumber = lastNumber + 1;
        }
        
        const adminCode = `ADMIN${adminNumber.toString().padStart(3, '0')}`;
        
        await db.pool.query(`
          INSERT INTO admins (admincode, userid)
          VALUES ($1, $2)
        `, [adminCode, newUser.id]);
        
      } catch (adminError) {
        console.error('Failed to create admin record:', adminError);
        // Don't fail the entire operation, but log the error
      }
    }

    // Send welcome email with credentials
    try {
      await EmailService.sendNewUserCredentials(
        email,
        newUser.username,
        temporaryPassword,
        role
      );
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
      // Continue with success response even if email fails
    }

    // Log admin action
    // console.log(`Admin ${req.user.email} created new user: ${email} with role: ${role}`);

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: {
        user: newUser.toJSON(),
        temporaryPassword: temporaryPassword // Include in response for admin reference
      }
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      code: 'CREATE_USER_ERROR'
    });
  }
});

// GET /api/admin/users - List all users
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search } = req.query;
    
    let query = 'SELECT * FROM users WHERE 1=1';
    const params = [];
    let paramCount = 1;

    // Add role filter
    if (role) {
      query += ` AND role = $${paramCount}`;
      params.push(role);
      paramCount++;
    }

    // Add search filter
    if (search) {
      query += ` AND (email ILIKE $${paramCount} OR username ILIKE $${paramCount} OR full_name ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }

    // Add pagination
    query += ` ORDER BY createdat DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(parseInt(limit));
    params.push((parseInt(page) - 1) * parseInt(limit));

    const db = require('../config/database');
    const result = await db.pool.query(query, params);
    
    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) FROM users WHERE 1=1';
    const countParams = [];
    let countParamCount = 1;

    if (role) {
      countQuery += ` AND role = $${countParamCount}`;
      countParams.push(role);
      countParamCount++;
    }

    if (search) {
      countQuery += ` AND (email ILIKE $${countParamCount} OR username ILIKE $${countParamCount} OR full_name ILIKE $${countParamCount})`;
      countParams.push(`%${search}%`);
    }

    const countResult = await db.pool.query(countQuery, countParams);
    const totalUsers = parseInt(countResult.rows[0].count);

    const users = result.rows.map(row => new User(row).toJSON());

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalUsers,
          pages: Math.ceil(totalUsers / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get users',
      code: 'GET_USERS_ERROR'
    });
  }
});

// GET /api/admin/users/:id - Get specific user
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    res.json({
      success: true,
      data: {
        user: user.toJSON()
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user',
      code: 'GET_USER_ERROR'
    });
  }
});

// PUT /api/admin/users/:id - Update user
router.put('/users/:id', validateUserUpdate, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Prevent admin from changing their own role
    if (existingUser.id === req.user.id && updateData.role && updateData.role !== existingUser.role) {
      return res.status(400).json({
        success: false,
        message: 'Cannot change your own role',
        code: 'CANNOT_CHANGE_OWN_ROLE'
      });
    }

    // Update user
    const updatedUser = await User.updateUser(id, updateData);
    
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Log admin action
    // console.log(`Admin ${req.user.email} updated user: ${updatedUser.email}`);

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        user: updatedUser.toJSON()
      }
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user',
      code: 'UPDATE_USER_ERROR'
    });
  }
});

// DELETE /api/admin/users/:id - Soft delete user (preserves order history)
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists (including inactive users for this operation)
    const db = require('../config/database');
    const result = await db.pool.query('SELECT * FROM users WHERE userid = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const existingUser = new User(result.rows[0]);

    // Prevent admin from deleting themselves
    if (existingUser.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
        code: 'CANNOT_DELETE_SELF'
      });
    }

    // Start a transaction to ensure all deletions happen together
    await db.pool.query('BEGIN');

    try {
      // If user is a dealer, delete from dealers table
      if (existingUser.role?.toLowerCase() === 'dealer') {
        await db.pool.query('DELETE FROM dealers WHERE userid = $1', [id]);
      }

      // If user is an admin, delete from admins table
      if (existingUser.role?.toLowerCase() === 'admin') {
        await db.pool.query('DELETE FROM admins WHERE userid = $1', [id]);
      }

      // Delete any existing sessions for this user
      await db.pool.query('DELETE FROM sessions WHERE user_id = $1', [id]);

      // Delete any existing OTPs for this user
      await db.pool.query('DELETE FROM otps WHERE email = $1', [existingUser.email]);

      // Finally, delete the user from users table
      await db.pool.query('DELETE FROM users WHERE userid = $1', [id]);

      // Commit the transaction
      await db.pool.query('COMMIT');

      // Log admin action
      // console.log(`Admin ${req.user.email} deleted user: ${existingUser.email} (${existingUser.role})`);

      res.json({
        success: true,
        message: 'User deleted successfully',
        data: {
          deletedUser: {
            id: existingUser.id,
            email: existingUser.email,
            username: existingUser.username,
            role: existingUser.role
          }
        }
      });

    } catch (deleteError) {
      // Rollback the transaction on error
      await db.pool.query('ROLLBACK');
      throw deleteError;
    }

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user',
      code: 'DELETE_USER_ERROR'
    });
  }
});

// POST /api/admin/users/:id/reset-password - Reset user password
router.post('/users/:id/reset-password', async (req, res) => {
  try {
    const { id } = req.params;
    const { newPassword } = req.body;

    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    let temporaryPassword;
    
    // If newPassword is provided, use it; otherwise generate one
    if (newPassword) {
      temporaryPassword = newPassword;
    } else {
      // Generate new temporary password
      temporaryPassword = crypto.randomBytes(8).toString('hex');
    }

    // Update password
    const updatedUser = await User.updatePassword(id, temporaryPassword);
    
    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Only send email if password was auto-generated (not when admin sets specific password)
    if (!newPassword) {
      try {
        await EmailService.sendNewUserCredentials(
          updatedUser.email,
          updatedUser.username,
          temporaryPassword,
          updatedUser.role
        );
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
        // Continue with success response even if email fails
      }
    }

    // Log admin action
    // console.log(`Admin ${req.user.email} reset password for user: ${updatedUser.email}`);

    res.json({
      success: true,
      message: 'Password reset successfully',
      data: {
        temporaryPassword: newPassword ? undefined : temporaryPassword // Only include if auto-generated
      }
    });

  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password',
      code: 'RESET_PASSWORD_ERROR'
    });
  }
});

// POST /api/admin/users/:id/toggle-status - Block/Unblock user
router.post('/users/:id/toggle-status', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists (including inactive users for this operation)
    const db = require('../config/database');
    const result = await db.pool.query('SELECT * FROM users WHERE userid = $1', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const existingUser = new User(result.rows[0]);

    // Prevent admin from blocking themselves
    if (existingUser.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot block your own account',
        code: 'CANNOT_BLOCK_SELF'
      });
    }

    // Toggle the isActive status
    const newStatus = !existingUser.isActive;
    
    const updateResult = await db.pool.query(
      'UPDATE users SET isactive = $1, updatedat = CURRENT_TIMESTAMP WHERE userid = $2 RETURNING *',
      [newStatus, id]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    const updatedUser = new User(updateResult.rows[0]);

    // If blocking the user, also invalidate their sessions
    if (!newStatus) {
      await db.pool.query('DELETE FROM sessions WHERE user_id = $1', [id]);
    }

    // Log admin action
    const action = newStatus ? 'unblocked' : 'blocked';
    // console.log(`Admin ${req.user.email} ${action} user: ${updatedUser.email} (${updatedUser.role})`);

    res.json({
      success: true,
      message: `User ${action} successfully`,
      data: {
        user: updatedUser.toJSON(),
        action: action
      }
    });

  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle user status',
      code: 'TOGGLE_STATUS_ERROR'
    });
  }
});

module.exports = router;