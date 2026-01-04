const brevo = require('@getbrevo/brevo');
const path = require('path');
const TemplateEngine = require('./templateEngine');

// Ensure environment variables are loaded with explicit path
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '../.env') });

// Global variables for lazy initialization
let apiInstance = null;
let isInitialized = false;

function initializeBrevoAPI() {
  if (isInitialized) return;
  
  if (!process.env.API_KEY) {
    console.error('❌ CRITICAL: API_KEY environment variable is missing!');
    console.error('📁 Tried loading from:', path.join(__dirname, '../.env'));
    throw new Error('API_KEY environment variable is required');
  }

  // Initialize Brevo API client
  apiInstance = new brevo.TransactionalEmailsApi();
  let apiKey = apiInstance.authentications['apiKey'];
  apiKey.apiKey = process.env.API_KEY;
  
  isInitialized = true;
}

class EmailService {
  static async sendEmail(to, subject, html, text = null) {
    try {
      // Initialize on first use
      initializeBrevoAPI();
      
      if (!process.env.API_KEY) {
        throw new Error('API_KEY environment variable is not configured');
      }

      const sendSmtpEmail = new brevo.SendSmtpEmail();
      
      sendSmtpEmail.subject = subject;
      sendSmtpEmail.htmlContent = html;
      sendSmtpEmail.textContent = text || html.replace(/<[^>]*>/g, ''); // Strip HTML for text version
      sendSmtpEmail.sender = { 
        name: process.env.COMPANY_NAME,
        email: process.env.FROM_EMAIL
      };
      sendSmtpEmail.to = [{ email: to }];

      const result = await apiInstance.sendTransacEmail(sendSmtpEmail);
      return result;
    } catch (error) {
      console.error(`❌ Failed to send email to ${to}:`, error.response?.body || error.message);
      throw error;
    }
  }

  static async sendOTP(email, otpCode, expirationMinutes = 15) {
    try {
      const subject = `Password Reset Code - ${process.env.COMPANY_NAME}`;
      
      // Use enhanced template engine for consistent branding
      const { html, text } = await TemplateEngine.renderEmailTemplate('otp', {
        email,
        otpCode,
        expirationMinutes
      });

      const result = await this.sendEmail(email, subject, html, text);
      return result;
    } catch (error) {
      console.error('❌ Failed to send OTP email:', error);
      throw error;
    }
  }

  static async sendNewUserCredentials(email, username, temporaryPassword, role) {
    try {
      const subject = `Welcome to ${process.env.COMPANY_NAME} - Account Created`;
      
      // Use enhanced template engine for consistent branding
      const { html, text } = await TemplateEngine.renderEmailTemplate('welcome', {
        email,
        username,
        temporaryPassword,
        role
      });

      return await this.sendEmail(email, subject, html, text);
    } catch (error) {
      console.error('Failed to send new user credentials email:', error);
      throw error;
    }
  }

  static async sendPasswordResetConfirmation(email) {
    try {
      const subject = `Password Reset Successful - ${process.env.COMPANY_NAME}`;
      
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Reset Successful</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9f9f9; padding: 30px; }
            .footer { background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
            .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
            .button {
              display: inline-block;
              background-color: #E85D2E;
              color: white;
              padding: 12px 24px;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${process.env.COMPANY_NAME}</h1>
              <h2>Password Reset Successful</h2>
            </div>
            
            <div class="content">
              <div class="success-icon">✅</div>
              
              <p>Hello,</p>
              
              <p>Your password has been successfully reset. You can now log in to your account using your new password.</p>
              
              <p>If you did not initiate this password reset, please contact our support team immediately.</p>
              
              <a href="${process.env.FRONTEND_URL}/login" class="button">Login to Your Account</a>
              
              <p>For security tips and best practices, we recommend:</p>
              <ul>
                <li>Use a strong, unique password</li>
                <li>Enable two-factor authentication if available</li>
                <li>Never share your login credentials</li>
                <li>Log out when using shared computers</li>
              </ul>
              
              <p>Best regards,<br>${process.env.COMPANY_NAME} Team</p>
            </div>
            
            <div class="footer">
              <p>&copy; ${process.env.COMPANY_YEAR} ${process.env.COMPANY_NAME}. All rights reserved.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const text = `
        ${process.env.COMPANY_NAME} - Password Reset Successful
        
        Hello,
        
        Your password has been successfully reset. You can now log in to your account using your new password.
        
        If you did not initiate this password reset, please contact our support team immediately.
        
        Login URL: ${process.env.FRONTEND_URL}/login
        
        For security tips and best practices, we recommend:
        - Use a strong, unique password
        - Enable two-factor authentication if available
        - Never share your login credentials
        - Log out when using shared computers
        
        Best regards,
        ${process.env.COMPANY_NAME} Team
        
        © ${process.env.COMPANY_YEAR} ${process.env.COMPANY_NAME}. All rights reserved.
        This is an automated message, please do not reply to this email.
      `;

      return await this.sendEmail(email, subject, html, text);
    } catch (error) {
      console.error('Failed to send password reset confirmation email:', error);
      throw error;
    }
  }

  static async sendPasswordChangeConfirmation(email) {
    try {
      const subject = `Password Changed Successfully - ${process.env.COMPANY_NAME}`;
      
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Password Changed Successfully</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9f9f9; padding: 30px; }
            .footer { background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
            .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
            .warning { background-color: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${process.env.COMPANY_NAME}</h1>
              <h2>Password Changed Successfully</h2>
            </div>
            
            <div class="content">
              <div class="success-icon">🔐</div>
              
              <p>Hello,</p>
              
              <p>Your account password has been successfully changed. This change was made from your profile settings.</p>
              
              <div class="warning">
                <h4>🔒 Security Notice:</h4>
                <p>If you did not make this change, please contact our support team immediately and consider the following:</p>
                <ul>
                  <li>Someone may have unauthorized access to your account</li>
                  <li>Change your password immediately</li>
                  <li>Review your account activity</li>
                  <li>Contact our support team for assistance</li>
                </ul>
              </div>
              
              <p><strong>Security Tips:</strong></p>
              <ul>
                <li>Use a strong, unique password for your account</li>
                <li>Never share your login credentials with anyone</li>
                <li>Log out when using shared or public computers</li>
                <li>Regularly review your account activity</li>
              </ul>
              
              <p>Thank you for keeping your account secure.</p>
              
              <p>Best regards,<br>${process.env.COMPANY_NAME} Team</p>
            </div>
            
            <div class="footer">
              <p>&copy; ${process.env.COMPANY_YEAR} ${process.env.COMPANY_NAME}. All rights reserved.</p>
              <p>This is an automated message, please do not reply to this email.</p>
            </div>
          </div>
        </body>
        </html>
      `;

      const text = `
        ${process.env.COMPANY_NAME} - Password Changed Successfully
        
        Hello,
        
        Your account password has been successfully changed. This change was made from your profile settings.
        
        SECURITY NOTICE:
        If you did not make this change, please contact our support team immediately and consider the following:
        - Someone may have unauthorized access to your account
        - Change your password immediately
        - Review your account activity
        - Contact our support team for assistance
        
        Security Tips:
        - Use a strong, unique password for your account
        - Never share your login credentials with anyone
        - Log out when using shared or public computers
        - Regularly review your account activity
        
        Thank you for keeping your account secure.
        
        Best regards,
        ${process.env.COMPANY_NAME} Team
        
        © ${process.env.COMPANY_YEAR} ${process.env.COMPANY_NAME}. All rights reserved.
        This is an automated message, please do not reply to this email.
      `;

      return await this.sendEmail(email, subject, html, text);
    } catch (error) {
      console.error('Failed to send password change confirmation email:', error);
      throw error;
    }
  }

}

module.exports = EmailService;