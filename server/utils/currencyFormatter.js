/**
 * Enhanced Currency Formatting Utility
 * Fixes the currency symbol issue and provides consistent formatting
 */

class CurrencyFormatter {
  /**
   * Format currency with proper Indian Rupee symbol
   * @param {number|string} amount - The amount to format
   * @param {string} locale - The locale to use (default: 'en-IN')
   * @param {object} options - Additional formatting options
   * @returns {string} Formatted currency string
   */
  static formatCurrency(amount, locale = 'en-IN', options = {}) {
    // Handle null, undefined, or empty values
    if (amount === null || amount === undefined || amount === '') {
      return '₹0.00';
    }

    // Convert to number if it's a string
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Handle invalid numbers
    if (isNaN(numericAmount)) {
      return '₹0.00';
    }

    // Default formatting options
    const defaultOptions = {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
      ...options
    };

    try {
      // Use Intl.NumberFormat for proper formatting
      const formatter = new Intl.NumberFormat(locale, defaultOptions);
      let formatted = formatter.format(numericAmount);
      
      // Fix the currency symbol issue - ensure we use ₹ instead of any other symbol
      // Replace any currency symbol with the proper rupee symbol
      formatted = formatted.replace(/[₹¹₨]/g, '₹');
      
      return formatted;
    } catch (error) {
      console.error('Currency formatting error:', error);
      // Fallback formatting
      return `₹${numericAmount.toLocaleString('en-IN', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })}`;
    }
  }

  /**
   * Format currency for PDF documents (clean format with Rs)
   * @param {number|string} amount - The amount to format
   * @returns {string} Clean formatted currency string with Rs
   */
  static formatCurrencyForPDF(amount) {
    if (amount === null || amount === undefined || amount === '') {
      return 'Rs 0.00';
    }

    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(numericAmount)) {
      return 'Rs 0.00';
    }

    // Use manual formatting for PDF to ensure consistency with Rs
    return 'Rs ' + numericAmount.toLocaleString('en-IN', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  }

  /**
   * Format currency for Word documents
   * @param {number|string} amount - The amount to format
   * @returns {string} Formatted currency string for Word
   */
  static formatCurrencyForWord(amount) {
    return this.formatCurrencyForPDF(amount); // Same as PDF for consistency
  }

  /**
   * Format currency for email templates
   * @param {number|string} amount - The amount to format
   * @returns {string} Formatted currency string for email
   */
  static formatCurrencyForEmail(amount) {
    return this.formatCurrency(amount);
  }

  /**
   * Parse currency string back to number
   * @param {string} currencyString - The currency string to parse
   * @returns {number} Numeric value
   */
  static parseCurrency(currencyString) {
    if (!currencyString || typeof currencyString !== 'string') {
      return 0;
    }

    // Remove currency symbol and commas, then parse
    const cleanString = currencyString.replace(/[₹¹₨,\s]/g, '');
    const parsed = parseFloat(cleanString);
    
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Validate if a value can be formatted as currency
   * @param {any} value - The value to validate
   * @returns {boolean} True if valid for currency formatting
   */
  static isValidCurrencyValue(value) {
    if (value === null || value === undefined) {
      return false;
    }

    const numericValue = typeof value === 'string' ? parseFloat(value) : value;
    return !isNaN(numericValue) && isFinite(numericValue);
  }

  /**
   * Format a range of currency values
   * @param {number} min - Minimum value
   * @param {number} max - Maximum value
   * @returns {string} Formatted range string
   */
  static formatCurrencyRange(min, max) {
    const formattedMin = this.formatCurrency(min);
    const formattedMax = this.formatCurrency(max);
    
    if (min === max) {
      return formattedMin;
    }
    
    return `${formattedMin} - ${formattedMax}`;
  }
}

module.exports = CurrencyFormatter;