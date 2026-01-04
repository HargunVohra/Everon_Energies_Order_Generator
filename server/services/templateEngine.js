/**
 * Enhanced Template Engine Core
 * Centralized service for PDF, Word, and Email template generation
 */

const CurrencyFormatter = require('../utils/currencyFormatter');
const DataEnhancementService = require('./dataEnhancementService');

class TemplateEngine {
  constructor() {
    this.templateCache = new Map();
    this.styleConfigurations = this.initializeStyleConfigurations();
  }

  /**
   * Initialize template style configurations
   * @returns {object} Style configurations for different template styles
   */
  initializeStyleConfigurations() {
    return {
      modern: {
        colors: {
          primary: '#E85D2E',
          secondary: '#2196F3',
          accent: '#4CAF50',
          text: '#333333',
          background: '#FFFFFF',
          lightBg: '#F8F9FA'
        },
        fonts: {
          heading: 'Helvetica-Bold',
          body: 'Helvetica',
          monospace: 'Courier'
        },
        spacing: {
          margin: 20,
          padding: 15,
          lineHeight: 1.4
        }
      },
      
      formal: {
        colors: {
          primary: '#1A365D',
          secondary: '#E85D2E',
          accent: '#718096',
          text: '#2D3748',
          background: '#FFFFFF',
          lightBg: '#F7FAFC'
        },
        fonts: {
          heading: 'Times-Bold',
          body: 'Times-Roman',
          monospace: 'Courier'
        },
        spacing: {
          margin: 25,
          padding: 20,
          lineHeight: 1.5
        }
      },
      
      minimal: {
        colors: {
          primary: '#000000',
          secondary: '#E85D2E',
          accent: '#666666',
          text: '#333333',
          background: '#FFFFFF',
          lightBg: '#F9F9F9'
        },
        fonts: {
          heading: 'Helvetica-Bold',
          body: 'Helvetica',
          monospace: 'Courier'
        },
        spacing: {
          margin: 15,
          padding: 10,
          lineHeight: 1.3
        }
      }
    };
  }

  /**
   * Core template rendering method
   * @param {string} templateType - Type of template (pdf, word, email)
   * @param {object} data - Data to render in template
   * @param {object} options - Rendering options
   * @returns {Promise<object>} Rendered template result
   */
  async renderTemplate(templateType, data, options = {}) {
    try {
      const startTime = Date.now();
      
      // Validate input
      if (!templateType || !data) {
        throw new Error('Template type and data are required');
      }

      // Get style configuration
      const style = options.style || 'modern';
      const styleConfig = this.getStyleConfiguration(style);

      // Enhance data if it's order data
      let enhancedData = data;
      if (data.orderid || data.items) {
        enhancedData = await DataEnhancementService.enrichOrderData(data);
      }

      // Route to appropriate renderer
      let result;
      switch (templateType.toLowerCase()) {
        case 'pdf':
          const PDFTemplateService = require('./pdfTemplateService');
          result = await PDFTemplateService.generateProfessionalPDF(enhancedData, style);
          break;
        case 'word':
          const WordTemplateService = require('./wordTemplateService');
          result = await WordTemplateService.generateProfessionalWord(enhancedData, style);
          break;
        case 'email':
          result = await this.renderEmailTemplate(options.emailType || 'order', enhancedData);
          break;
        default:
          throw new Error(`Unsupported template type: ${templateType}`);
      }

      // Check performance requirement (< 5 seconds)
      const processingTime = Date.now() - startTime;
      if (processingTime > 5000) {
        console.warn(`Template generation took ${processingTime}ms, exceeding 5 second limit`);
      }

      return {
        success: true,
        result,
        processingTime,
        templateType,
        style,
        generatedAt: new Date()
      };

    } catch (error) {
      console.error('Template rendering error:', error);
      return {
        success: false,
        error: error.message,
        templateType,
        fallback: this.generateFallbackTemplate(templateType, data)
      };
    }
  }

  /**
   * Generate PDF template
   * @param {object} orderData - Order data to render
   * @param {string} templateStyle - Style to apply
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generatePDF(orderData, templateStyle = 'modern') {
    return await this.renderTemplate('pdf', orderData, { style: templateStyle });
  }

  /**
   * Generate Word template
   * @param {object} orderData - Order data to render
   * @param {string} templateStyle - Style to apply
   * @returns {Promise<Buffer>} Word document buffer
   */
  async generateWord(orderData, templateStyle = 'modern') {
    return await this.renderTemplate('word', orderData, { style: templateStyle });
  }

  /**
   * Render email template
   * @param {string} emailType - Type of email (otp, welcome, order, etc.)
   * @param {object} data - Email data
   * @returns {Promise<object>} Email HTML and text content
   */
  async renderEmailTemplate(emailType, data) {
    try {
      const cacheKey = `email_${emailType}_${JSON.stringify(data).substring(0, 50)}`;
      
      // Check cache first
      if (this.templateCache.has(cacheKey)) {
        return this.templateCache.get(cacheKey);
      }

      let html, text;
      const styleConfig = this.getStyleConfiguration('modern'); // Always use modern for emails

      switch (emailType.toLowerCase()) {
        case 'otp':
          ({ html, text } = this.generateOTPEmailTemplate(data, styleConfig));
          break;
        case 'welcome':
          ({ html, text } = this.generateWelcomeEmailTemplate(data, styleConfig));
          break;
        case 'order':
          ({ html, text } = this.generateOrderEmailTemplate(data, styleConfig));
          break;
        case 'password_reset':
          ({ html, text } = this.generatePasswordResetEmailTemplate(data, styleConfig));
          break;
        default:
          throw new Error(`Unsupported email type: ${emailType}`);
      }

      const result = { html, text };
      
      // Cache the result
      this.templateCache.set(cacheKey, result);
      
      return result;

    } catch (error) {
      console.error('Email template rendering error:', error);
      throw error;
    }
  }

  /**
   * Format currency using the enhanced formatter
   * @param {number|string} amount - Amount to format
   * @param {string} locale - Locale for formatting
   * @returns {string} Formatted currency string
   */
  formatCurrency(amount, locale = 'en-IN') {
    return CurrencyFormatter.formatCurrency(amount, locale);
  }

  /**
   * Validate and enrich order data
   * @param {object} orderData - Order data to validate and enrich
   * @returns {Promise<object>} Enhanced and validated order data
   */
  async validateAndEnrichOrderData(orderData) {
    try {
      // Validate data completeness
      const validation = DataEnhancementService.validateOrderData(orderData);
      
      if (!validation.isValid) {
        console.warn('Order data validation warnings:', validation.missingFields);
      }

      // Enrich the data
      const enhancedData = await DataEnhancementService.enrichOrderData(orderData);
      
      return {
        ...enhancedData,
        validation
      };

    } catch (error) {
      console.error('Data validation and enrichment error:', error);
      throw error;
    }
  }

  /**
   * Get style configuration by name
   * @param {string} styleName - Name of the style
   * @returns {object} Style configuration
   */
  getStyleConfiguration(styleName) {
    const style = this.styleConfigurations[styleName];
    if (!style) {
      console.warn(`Style '${styleName}' not found, using 'modern' as fallback`);
      return this.styleConfigurations.modern;
    }
    return style;
  }

  /**
   * Update style configuration
   * @param {string} styleName - Name of the style to update
   * @param {object} newConfig - New configuration
   */
  updateStyleConfiguration(styleName, newConfig) {
    this.styleConfigurations[styleName] = {
      ...this.styleConfigurations[styleName],
      ...newConfig
    };
    
    // Clear cache to force regeneration with new styles
    this.clearCache();
  }

  /**
   * Generate fallback template when main generation fails
   * @param {string} templateType - Type of template
   * @param {object} data - Original data
   * @returns {object} Fallback template result
   */
  generateFallbackTemplate(templateType, data) {
    try {
      switch (templateType.toLowerCase()) {
        case 'pdf':
          return { message: 'PDF generation failed, please try again', type: 'pdf_fallback' };
        case 'word':
          return { message: 'Word document generation failed, please try again', type: 'word_fallback' };
        case 'email':
          return { 
            html: '<p>Email template generation failed</p>', 
            text: 'Email template generation failed',
            type: 'email_fallback'
          };
        default:
          return { message: 'Template generation failed', type: 'generic_fallback' };
      }
    } catch (error) {
      return { message: 'Fallback template generation failed', error: error.message };
    }
  }

  /**
   * Generate OTP email template
   * @param {object} data - OTP email data
   * @param {object} styleConfig - Style configuration
   * @returns {object} HTML and text content
   */
  generateOTPEmailTemplate(data, styleConfig) {
    const { otpCode, expirationMinutes = 15, email } = data;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Password Reset Code</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: ${styleConfig.colors.text}; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: ${styleConfig.colors.primary}; color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background-color: ${styleConfig.colors.lightBg}; padding: 40px 30px; border-radius: 0 0 8px 8px; }
          .otp-code { 
            background-color: white; 
            border: 3px solid ${styleConfig.colors.primary}; 
            padding: 25px; 
            text-align: center; 
            font-size: 36px; 
            font-weight: bold; 
            letter-spacing: 8px; 
            margin: 30px 0;
            border-radius: 12px;
            color: ${styleConfig.colors.primary};
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          }
          .warning { 
            background-color: #fff3cd; 
            border: 1px solid #ffc107; 
            color: #856404; 
            padding: 15px; 
            border-radius: 8px; 
            margin: 20px 0;
            font-weight: bold;
          }
          .footer { background-color: ${styleConfig.colors.text}; color: white; padding: 20px; text-align: center; font-size: 12px; margin-top: 20px; border-radius: 8px; }
          .company-name { font-size: 28px; font-weight: bold; margin-bottom: 10px; }
          .subtitle { font-size: 16px; opacity: 0.9; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="company-name">${process.env.COMPANY_NAME}</div>
            <div class="subtitle">Password Reset Request</div>
          </div>
          
          <div class="content">
            <p>Hello,</p>
            
            <p>We received a request to reset your password. Use the following code to reset your password:</p>
            
            <div class="otp-code">${otpCode}</div>
            
            <p><strong>This code will expire in ${expirationMinutes} minutes.</strong></p>
            
            <p>If you didn't request a password reset, please ignore this email. Your password will remain unchanged.</p>
            
            <div class="warning">
              🔒 For security reasons, never share this code with anyone.
            </div>
            
            <p>Best regards,<br><strong>${process.env.COMPANY_NAME} Team</strong></p>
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
EverOn Energies - Password Reset Request

Hello,

We received a request to reset your password. Use the following code to reset your password:

${otpCode}

This code will expire in ${expirationMinutes} minutes.

If you didn't request a password reset, please ignore this email. Your password will remain unchanged.

For security reasons, never share this code with anyone.

Best regards,
EverOn Energies Team

© 2026 EverOn Energies. All rights reserved.
This is an automated message, please do not reply to this email.
    `;

    return { html, text };
  }

  /**
   * Generate welcome email template
   * @param {object} data - Welcome email data
   * @param {object} styleConfig - Style configuration
   * @returns {object} HTML and text content
   */
  generateWelcomeEmailTemplate(data, styleConfig) {
    const { email, username, temporaryPassword, role } = data;
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to EverOn Energies</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: ${styleConfig.colors.text}; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: ${styleConfig.colors.primary}; color: white; padding: 30px 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background-color: ${styleConfig.colors.lightBg}; padding: 40px 30px; border-radius: 0 0 8px 8px; }
          .credentials { 
            background-color: white; 
            border: 1px solid #ddd; 
            padding: 25px; 
            margin: 25px 0;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .credential-item { margin: 15px 0; display: flex; justify-content: space-between; align-items: center; }
          .credential-label { font-weight: bold; color: ${styleConfig.colors.primary}; }
          .credential-value { font-family: monospace; background-color: ${styleConfig.colors.lightBg}; padding: 5px 10px; border-radius: 4px; }
          .button {
            display: inline-block;
            background-color: ${styleConfig.colors.primary};
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 8px;
            margin: 25px 0;
            font-weight: bold;
          }
          .warning { 
            background-color: #fff3cd; 
            border: 1px solid #ffc107; 
            color: #856404; 
            padding: 15px; 
            border-radius: 8px; 
            margin: 20px 0;
            font-weight: bold;
          }
          .footer { background-color: ${styleConfig.colors.text}; color: white; padding: 20px; text-align: center; font-size: 12px; margin-top: 20px; border-radius: 8px; }
          .company-name { font-size: 28px; font-weight: bold; margin-bottom: 10px; }
          .subtitle { font-size: 16px; opacity: 0.9; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="company-name">EverOn Energies</div>
            <div class="subtitle">Welcome to Our Platform!</div>
          </div>
          
          <div class="content">
            <p>Hello,</p>
            
            <p>Your account has been created successfully! You can now access the EverOn Energies platform with the following credentials:</p>
            
            <div class="credentials">
              <div class="credential-item">
                <span class="credential-label">Email:</span>
                <span class="credential-value">${email}</span>
              </div>
              <div class="credential-item">
                <span class="credential-label">Username:</span>
                <span class="credential-value">${username}</span>
              </div>
              <div class="credential-item">
                <span class="credential-label">Temporary Password:</span>
                <span class="credential-value">${temporaryPassword}</span>
              </div>
              <div class="credential-item">
                <span class="credential-label">Role:</span>
                <span class="credential-value">${role}</span>
              </div>
            </div>
            
            <div class="warning">
              🔒 For security reasons, please change your password after your first login.
            </div>
            
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/login" class="button">Login to Your Account</a>
            
            <p>If you have any questions or need assistance, please contact our support team.</p>
            
            <p>Best regards,<br><strong>EverOn Energies Team</strong></p>
          </div>
          
          <div class="footer">
            <p>&copy; 2026 EverOn Energies. All rights reserved.</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const text = `
EverOn Energies - Welcome to Our Platform!

Hello,

Your account has been created successfully! You can now access the EverOn Energies platform with the following credentials:

Email: ${email}
Username: ${username}
Temporary Password: ${temporaryPassword}
Role: ${role}

For security reasons, please change your password after your first login.

Login URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/login

If you have any questions or need assistance, please contact our support team.

Best regards,
EverOn Energies Team

© 2026 EverOn Energies. All rights reserved.
This is an automated message, please do not reply to this email.
    `;

    return { html, text };
  }

  /**
   * Generate order email template
   * @param {object} data - Order email data
   * @param {object} styleConfig - Style configuration
   * @returns {object} HTML and text content
   */
  generateOrderEmailTemplate(data, styleConfig) {
    // This would be implemented based on existing order email logic
    // For now, return a basic template
    return {
      html: '<p>Order email template - to be implemented</p>',
      text: 'Order email template - to be implemented'
    };
  }

  /**
   * Generate password reset email template
   * @param {object} data - Password reset email data
   * @param {object} styleConfig - Style configuration
   * @returns {object} HTML and text content
   */
  generatePasswordResetEmailTemplate(data, styleConfig) {
    // This would be implemented based on existing password reset email logic
    // For now, return a basic template
    return {
      html: '<p>Password reset email template - to be implemented</p>',
      text: 'Password reset email template - to be implemented'
    };
  }

  /**
   * Clear template cache
   */
  clearCache() {
    this.templateCache.clear();
  }

  /**
   * Get cache statistics
   * @returns {object} Cache statistics
   */
  getCacheStats() {
    return {
      size: this.templateCache.size,
      keys: Array.from(this.templateCache.keys())
    };
  }
}

// Export singleton instance
module.exports = new TemplateEngine();