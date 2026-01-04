const express = require('express');
const router = express.Router();
const User = require('../models/User');
const OTP = require('../models/OTP');
const JWTUtils = require('../utils/jwt');
const EmailService = require('../services/emailService');
const { verifyToken, requireAuth, requireGuest } = require('../middleware/auth');
const {
  validateLogin,
  validatePasswordResetRequest,
  validateOTPVerification,
  validatePasswordReset
} = require('../middleware/validation');

// Apply token verification to all routes
router.use(verifyToken);

// POST /api/auth/login - User login
router.post('/login', validateLogin, async (req, res) => {
  try {
    // If user is already authenticated, return their current session
    if (req.user && req.session) {
      console.log('User already authenticated, returning current session');
      return res.json({
        success: true,
        message: 'Already authenticated',
        data: {
          user: req.user.toJSON(),
          redirectTo: req.user.role?.toLowerCase() === 'dealer' ? '/products' : '/dashboard'
        }
      });
    }

    const { emailOrUsername, password } = req.body;

    // Authenticate user
    const authResult = await User.authenticate(emailOrUsername, password);
    
    // Handle authentication errors
    if (!authResult || authResult.error) {
      if (authResult && authResult.error === 'ACCOUNT_BLOCKED') {
        return res.status(200).json({
          success: false,
          message: 'Your account has been terminated. Please contact the administrator.',
          code: 'ACCOUNT_BLOCKED'
        });
      }
      
      return res.status(200).json({
        success: false,
        message: 'Invalid email or password',
        code: 'INVALID_CREDENTIALS'
      });
    }

    const user = authResult;

    // Create session
    const sessionData = await JWTUtils.createUserSession(
      user,
      req.ip,
      req.get('User-Agent')
    );

    // Set secure cookie
    JWTUtils.setTokenCookie(res, sessionData.token);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        user: sessionData.user,
        redirectTo: user.role?.toLowerCase() === 'dealer' ? '/products' : '/dashboard'
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      code: 'LOGIN_ERROR'
    });
  }
});

// POST /api/auth/logout - User logout
router.post('/logout', requireAuth, async (req, res) => {
  try {
    // Destroy session
    if (req.token) {
      await JWTUtils.destroySession(req.token);
    }

    // Clear cookie
    JWTUtils.clearTokenCookie(res);

    res.json({
      success: true,
      message: 'Logout successful',
      data: {
        redirectTo: '/login'
      }
    });

  } catch (error) {
    console.error('Logout error:', error);
    
    // Still clear cookie even if session destruction fails
    JWTUtils.clearTokenCookie(res);
    
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      code: 'LOGOUT_ERROR'
    });
  }
});

// GET /api/auth/me - Get current user
router.get('/me', async (req, res) => {
  try {
    // Check if this is an auth status check (to avoid console errors)
    const isAuthCheck = req.headers['x-auth-check'] === 'true';
    
    if (!req.user) {
      if (isAuthCheck) {
        // Return 200 with unauthenticated status for auth checks
        return res.json({
          success: false,
          authenticated: false,
          message: 'Not authenticated'
        });
      } else {
        // Return 401 for regular API calls
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
          code: 'AUTHENTICATION_REQUIRED'
        });
      }
    }

    res.json({
      success: true,
      authenticated: true,
      data: {
        user: req.user.toJSON()
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user data',
      code: 'GET_USER_ERROR'
    });
  }
});

// POST /api/auth/forgot-password - Request password reset
router.post('/forgot-password', requireGuest, validatePasswordResetRequest, async (req, res) => {
  try {
    const { email } = req.body;

    // Check if user exists
    const user = await User.findByEmail(email);
    
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Email address not found in our system',
        code: 'EMAIL_NOT_FOUND'
      });
    }

    // Generate 4-digit OTP
    const otpResult = await OTP.create(email, 15); // 15 minutes expiration

    // Send OTP via email using new Brevo API
    try {
      await EmailService.sendOTP(email, otpResult.plainCode, 15);
    } catch (emailError) {
      console.error('❌ Failed to send OTP email:', emailError.message);
      console.error('Full error:', emailError);
      
      // Return error if email fails to send
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email. Please try again.',
        code: 'EMAIL_SEND_FAILED'
      });
    }

    res.json({
      success: true,
      message: 'A 4-digit password reset code has been sent to your email',
      data: {
        email: email,
        expiresIn: 15 // minutes
      }
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process password reset request',
      code: 'FORGOT_PASSWORD_ERROR'
    });
  }
});

// POST /api/auth/verify-otp - Verify OTP code
router.post('/verify-otp', requireGuest, validateOTPVerification, async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Validate required fields
    if (!email || !otp) {
      console.log(`❌ Missing required fields - email: ${email}, otp: ${otp}`);
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Check OTP validity without marking as used
    const isValid = await OTP.checkValid(email, otp);
    
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP code',
        code: 'INVALID_OTP'
      });
    }

    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: {
        email: email,
        verified: true
      }
    });

  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP',
      code: 'OTP_VERIFICATION_ERROR'
    });
  }
});

// POST /api/auth/reset-password - Reset password with OTP
router.post('/reset-password', requireGuest, validatePasswordReset, async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    // Validate required fields
    if (!email || !otp || !newPassword) {
      console.log(`❌ Missing required fields - email: ${email}, otp: ${otp}, newPassword: ${newPassword ? '[PROVIDED]' : '[MISSING]'}`);
      return res.status(400).json({
        success: false,
        message: 'Email, OTP, and new password are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Verify and consume the OTP
    const isValidOTP = await OTP.verify(email, otp);
    
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP code',
        code: 'INVALID_OTP'
      });
    }

    // Find user
    const user = await User.findByEmail(email);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    // Update password
    await User.updatePassword(user.id, newPassword);

    // Destroy all existing sessions for this user
    await JWTUtils.destroyAllUserSessions(user.id);

    // Send password reset confirmation email
    try {
      await EmailService.sendPasswordResetConfirmation(email);
    } catch (emailError) {
      console.error('Failed to send password reset confirmation email:', emailError);
      // Continue with success response even if email fails
    }

    res.json({
      success: true,
      message: 'Password reset successful',
      data: {
        redirectTo: '/login'
      }
    });

  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset password',
      code: 'PASSWORD_RESET_ERROR'
    });
  }
});



// POST /api/auth/refresh - Refresh authentication token
router.post('/refresh', requireAuth, async (req, res) => {
  try {
    if (!req.token) {
      return res.status(401).json({
        success: false,
        message: 'No token to refresh',
        code: 'NO_TOKEN'
      });
    }

    // Refresh token
    const newSessionData = await JWTUtils.refreshToken(req.token);
    
    if (!newSessionData) {
      return res.status(401).json({
        success: false,
        message: 'Failed to refresh token',
        code: 'REFRESH_FAILED'
      });
    }

    // Set new cookie
    JWTUtils.setTokenCookie(res, newSessionData.token);

    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        user: newSessionData.user
      }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh token',
      code: 'REFRESH_ERROR'
    });
  }
});

// PUT /api/auth/profile - Update user profile
router.put('/profile', requireAuth, async (req, res) => {
  try {
    
    const { fullName, email, phoneNumber, username } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role?.toLowerCase();

    // Validate required fields
    if (!fullName || !username) {
      console.log('❌ Missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Full name and username are required',
        code: 'MISSING_FIELDS'
      });
    }

    // For dealers, only allow updating fullName, phoneNumber, and username (not email)
    // For admins, allow updating all fields including email
    let updateData = {
      full_name: fullName,
      phonenumber: phoneNumber,
      username: username
    };

    if (userRole === 'admin' && email) {
      updateData.email = email;
      
      // Check if email is already taken by another user (only for admin updates)
      const existingUserByEmail = await User.findByEmail(email);
      if (existingUserByEmail && existingUserByEmail.id !== userId) {
        console.log('❌ Email already taken by another user');
        return res.status(400).json({
          success: false,
          message: 'Email is already taken by another user',
          code: 'EMAIL_TAKEN'
        });
      }
    }

    // Update user profile
    const updatedUser = await User.updateUser(userId, updateData);

    if (!updatedUser) {
      console.log('❌ User not found during update');
      return res.status(404).json({
        success: false,
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        user: updatedUser.toJSON()
      }
    });

  } catch (error) {
    console.error('❌ Profile update error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      code: 'PROFILE_UPDATE_ERROR'
    });
  }
});

// POST /api/auth/register - Create new user (admin only)
router.post('/register', requireAuth, async (req, res) => {
  try {
    // Check if user is admin
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.',
        code: 'ADMIN_ACCESS_REQUIRED'
      });
    }

    const { fullName, email, phoneNumber, username, password, role } = req.body;

    // Validate required fields
    if (!fullName || !email || !username || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Validate role
    if (!['admin', 'dealer'].includes(role.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be admin or dealer',
        code: 'INVALID_ROLE'
      });
    }

    // Check if email or username already exists
    const existingUserByEmail = await User.findByEmail(email);
    if (existingUserByEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email is already registered',
        code: 'EMAIL_EXISTS'
      });
    }

    // Create new user
    const newUser = await User.create({
      fullName,
      email,
      phoneNumber,
      username,
      password,
      role: role.toLowerCase()
    });

    res.json({
      success: true,
      message: `${role} created successfully`,
      data: {
        user: newUser.toJSON()
      }
    });

  } catch (error) {
    console.error('User creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user',
      code: 'USER_CREATION_ERROR'
    });
  }
});

// POST /api/auth/create-user - Admin creates new user with OTP verification
router.post('/create-user', requireAuth, async (req, res) => {
  try {
    
    // Check if user is admin
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      console.log(`❌ Access denied for role: ${req.user.role}`);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const { fullName, username, email, phoneNumber, role } = req.body;

    // Validate required fields
    if (!fullName || !username || !email || !role) {
      return res.status(400).json({
        success: false,
        message: 'Full name, username, email, and role are required'
      });
    }

    // Check if username already exists
    const existingUsername = await User.findByUsername(username);
    if (existingUsername) {
      return res.status(400).json({
        success: false,
        message: 'Username already exists'
      });
    }

    // Check if email already exists
    const existingEmail = await User.findByEmail(email);
    if (existingEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists'
      });
    }

    // Check if phone number already exists (if provided)
    if (phoneNumber) {
      const existingPhone = await User.findByPhoneNumber(phoneNumber);
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: 'Phone number already exists'
        });
      }
    }

    // Generate and send OTP
    const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
    
    // Store OTP
    await OTP.create(email, otpCode, 'user_creation');
    
    // Send OTP email
    const otpEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Account Creation OTP - EverOn Energies</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #E85D2E, #ff6b35); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .otp-code { background: #E85D2E; color: white; padding: 15px; text-align: center; font-size: 24px; font-weight: bold; border-radius: 8px; margin: 20px 0; letter-spacing: 3px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Account Creation Verification</h1>
            <h2>EverOn Energies</h2>
          </div>
          
          <div class="content">
            <p>Hello,</p>
            
            <p>An administrator is creating a new account for you on the EverOn Energies platform.</p>
            
            <p><strong>Account Details:</strong></p>
            <ul>
              <li><strong>Full Name:</strong> ${fullName}</li>
              <li><strong>Username:</strong> ${username}</li>
              <li><strong>Email:</strong> ${email}</li>
              <li><strong>Role:</strong> ${role.charAt(0).toUpperCase() + role.slice(1)}</li>
            </ul>
            
            <p>Please provide the following OTP code to the administrator to complete your account creation:</p>
            
            <div class="otp-code">${otpCode}</div>
            
            <p><strong>Important:</strong></p>
            <ul>
              <li>This OTP is valid for 10 minutes only</li>
              <li>Do not share this code with anyone except the administrator</li>
              <li>If you did not request this account, please ignore this email</li>
            </ul>
            
            <p>Once your account is created, you will receive your login credentials via email.</p>
            
            <p>Thank you,<br>EverOn Energies Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; 2026 EverOn Energies. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await EmailService.sendEmail(
      email,
      'Account Creation OTP - EverOn Energies',
      otpEmailHtml
    );

    // Store user data temporarily (we'll create the user after OTP verification)
    const tempUserData = {
      fullName,
      username,
      email,
      phoneNumber,
      role,
      createdBy: req.user.id
    };

    res.json({
      success: true,
      message: 'OTP sent to user email. Please verify to complete account creation.',
      data: {
        email,
        tempUserData
      }
    });

  } catch (error) {
    console.error('❌ Error in create user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to initiate user creation: ' + error.message
    });
  }
});

// POST /api/auth/verify-user-creation - Verify OTP and create user
router.post('/verify-user-creation', requireAuth, async (req, res) => {
  try {
    
    // Check if user is admin
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const { email, otpCode, userData } = req.body;

    if (!email || !otpCode || !userData) {
      return res.status(400).json({
        success: false,
        message: 'Email, OTP code, and user data are required'
      });
    }

    // Verify OTP
    const isValidOTP = await OTP.verify(email, otpCode, 'user_creation');
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP'
      });
    }

    // Generate random 6-digit alphanumeric password
    const generatePassword = () => {
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let password = '';
      for (let i = 0; i < 6; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      return password;
    };

    const generatedPassword = generatePassword();

    // Create the user
    const newUser = await User.create({
      fullName: userData.fullName,
      username: userData.username,
      email: userData.email,
      phoneNumber: userData.phoneNumber,
      role: userData.role,
      password: generatedPassword
    });

    // If user is a dealer, create dealer record
    if (userData.role.toLowerCase() === 'dealer') {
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
    if (userData.role.toLowerCase() === 'admin') {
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

    // Send password email to user
    const passwordEmailHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Account Created - EverOn Energies</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #4CAF50, #45a049); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }
          .credentials { background: #E85D2E; color: white; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }
          .password { font-size: 24px; font-weight: bold; letter-spacing: 2px; margin: 10px 0; }
          .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Welcome to EverOn Energies!</h1>
            <h2>Your Account Has Been Created</h2>
          </div>
          
          <div class="content">
            <p>Hello ${userData.fullName},</p>
            
            <p>Your account has been successfully created on the EverOn Energies platform by an administrator.</p>
            
            <div class="credentials">
              <h3>Your Login Credentials</h3>
              <p><strong>Username:</strong> ${userData.username}</p>
              <p><strong>Email:</strong> ${userData.email}</p>
              <p><strong>Password:</strong></p>
              <div class="password">${generatedPassword}</div>
            </div>
            
            <div class="warning">
              <h4>🔒 Important Security Information:</h4>
              <ul>
                <li><strong>Change your password immediately</strong> after your first login</li>
                <li>Keep your credentials secure and do not share them</li>
                <li>Use the "Change Password" option in your profile</li>
                <li>Contact support if you have any issues accessing your account</li>
              </ul>
            </div>
            
            <p><strong>Your Role:</strong> ${userData.role.charAt(0).toUpperCase() + userData.role.slice(1)}</p>
            
            <p><strong>Next Steps:</strong></p>
            <ol>
              <li>Visit the EverOn Energies platform</li>
              <li>Log in using your credentials above</li>
              <li>Change your password in your profile settings</li>
              <li>Complete your profile information</li>
              <li>Start using the platform features</li>
            </ol>
            
            <p>If you have any questions or need assistance, please contact our support team.</p>
            
            <p>Welcome aboard!<br>EverOn Energies Team</p>
          </div>
          
          <div class="footer">
            <p>&copy; 2026 EverOn Energies. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await EmailService.sendEmail(
      userData.email,
      'Welcome to EverOn Energies - Your Account Credentials',
      passwordEmailHtml
    );

    // Clean up OTP
    await OTP.deleteByEmail(email, 'user_creation');

    res.json({
      success: true,
      message: 'Account created successfully. Login credentials sent to user email.',
      data: {
        user: {
          id: newUser.id,
          fullName: newUser.fullName,
          username: newUser.username,
          email: newUser.email,
          role: newUser.role
        }
      }
    });

  } catch (error) {
    console.error('❌ Error verifying user creation:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create user: ' + error.message
    });
  }
});

// POST /api/auth/change-password-request - Request OTP for password change (authenticated users)
router.post('/change-password-request', requireAuth, async (req, res) => {
  try {
    const userEmail = req.user.email;

    // console.log(`🔐 Password change OTP request for authenticated user: ${userEmail}`);

    // Generate 4-digit OTP
    const otpResult = await OTP.create(userEmail, 15, 'password_change'); // 15 minutes expiration

    // Send OTP via email
    try {
      await EmailService.sendOTP(userEmail, otpResult.plainCode, 15);
    } catch (emailError) {
      console.error('❌ Failed to send password change OTP email:', emailError.message);
      console.error('Full error:', emailError);
      
      return res.status(500).json({
        success: false,
        message: 'Failed to send OTP email. Please try again.',
        code: 'EMAIL_SEND_FAILED'
      });
    }

    res.json({
      success: true,
      message: 'A 4-digit verification code has been sent to your email',
      data: {
        email: userEmail,
        expiresIn: 15 // minutes
      }
    });

  } catch (error) {
    console.error('Password change OTP request error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process password change request',
      code: 'PASSWORD_CHANGE_REQUEST_ERROR'
    });
  }
});

// POST /api/auth/change-password-verify - Verify OTP and change password (authenticated users)
router.post('/change-password-verify', requireAuth, async (req, res) => {
  try {
    const { otp, newPassword } = req.body;
    const userEmail = req.user.email;
    const userId = req.user.id;

    // console.log(`🔐 Password change verification for user: ${userEmail}, OTP: ${otp}`);

    // Validate required fields
    if (!otp || !newPassword) {
      console.log(`❌ Missing required fields - otp: ${otp}, newPassword: ${newPassword ? '[PROVIDED]' : '[MISSING]'}`);
      return res.status(400).json({
        success: false,
        message: 'OTP and new password are required',
        code: 'MISSING_FIELDS'
      });
    }

    // Verify and consume the OTP
    const isValidOTP = await OTP.verify(userEmail, otp, 'password_change');
    
    if (!isValidOTP) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP code',
        code: 'INVALID_OTP'
      });
    }

    // Update password
    await User.updatePassword(userId, newPassword);

    // Destroy all existing sessions for this user except current one
    await JWTUtils.destroyAllUserSessions(userId, req.token);

    // Send password change confirmation email
    try {
      await EmailService.sendPasswordChangeConfirmation(userEmail);
    } catch (emailError) {
      console.error('Failed to send password change confirmation email:', emailError);
      // Continue with success response even if email fails
    }

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Password change verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password',
      code: 'PASSWORD_CHANGE_ERROR'
    });
  }
});

module.exports = router;

module.exports = router;