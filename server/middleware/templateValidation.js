/**
 * Template Validation Middleware
 * Validates template requests and provides error handling
 */

class TemplateValidation {
  /**
   * Validate template generation request
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   * @param {function} next - Next middleware function
   */
  static validateTemplateRequest(req, res, next) {
    try {
      const { orderData, style } = req.body;
      
      // Validate order data presence
      if (!orderData) {
        return res.status(400).json({
          success: false,
          message: 'Order data is required for template generation',
          errorCode: 'MISSING_ORDER_DATA'
        });
      }

      // Validate order data structure
      if (!orderData.orderid && !orderData.orderreference) {
        return res.status(400).json({
          success: false,
          message: 'Order must have either orderid or orderreference',
          errorCode: 'INVALID_ORDER_STRUCTURE'
        });
      }

      // Validate style parameter
      const validStyles = ['modern', 'formal', 'minimal'];
      if (style && !validStyles.includes(style)) {
        return res.status(400).json({
          success: false,
          message: `Invalid style. Must be one of: ${validStyles.join(', ')}`,
          errorCode: 'INVALID_STYLE'
        });
      }

      // Add validation metadata to request
      req.templateValidation = {
        isValid: true,
        style: style || 'modern',
        orderData
      };

      next();
    } catch (error) {
      console.error('Template validation error:', error);
      res.status(500).json({
        success: false,
        message: 'Template validation failed',
        errorCode: 'VALIDATION_ERROR'
      });
    }
  }

  /**
   * Performance monitoring middleware
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   * @param {function} next - Next middleware function
   */
  static performanceMonitor(req, res, next) {
    req.startTime = Date.now();
    
    // Override res.json to capture response time
    const originalJson = res.json;
    res.json = function(data) {
      const processingTime = Date.now() - req.startTime;
      
      // Log performance warning if over 5 seconds
      if (processingTime > 5000) {
        console.warn(`⚠️ Template generation took ${processingTime}ms (over 5s limit)`);
      }
      
      // Add processing time to response
      if (data && typeof data === 'object') {
        data.processingTime = processingTime;
      }
      
      return originalJson.call(this, data);
    };
    
    next();
  }

  /**
   * Error handling middleware for template operations
   * @param {Error} error - Error object
   * @param {object} req - Express request object
   * @param {object} res - Express response object
   * @param {function} next - Next middleware function
   */
  static handleTemplateError(error, req, res, next) {
    console.error('Template generation error:', error);
    
    // Determine error type and provide appropriate response
    let statusCode = 500;
    let errorCode = 'TEMPLATE_ERROR';
    let message = 'Template generation failed';
    
    if (error.message.includes('timeout')) {
      statusCode = 408;
      errorCode = 'TEMPLATE_TIMEOUT';
      message = 'Template generation timed out';
    } else if (error.message.includes('memory')) {
      statusCode = 507;
      errorCode = 'INSUFFICIENT_MEMORY';
      message = 'Insufficient memory for template generation';
    } else if (error.message.includes('validation')) {
      statusCode = 400;
      errorCode = 'VALIDATION_ERROR';
      message = 'Template data validation failed';
    }
    
    res.status(statusCode).json({
      success: false,
      message,
      errorCode,
      fallback: {
        message: 'Please try again or contact support if the issue persists',
        supportEmail: process.env.SUPPORT_EMAIL
      }
    });
  }
}

module.exports = TemplateValidation;