/**
 * Visual Enhancement Service
 * Adds charts, progress indicators, and visual elements to templates
 */

class VisualEnhancementService {
  /**
   * Generate simple ASCII chart for order data
   * @param {array} data - Data points for chart
   * @param {object} options - Chart options
   * @returns {string} ASCII chart representation
   */
  static generateSimpleChart(data, options = {}) {
    try {
      const { title = 'Chart', width = 40, height = 10 } = options;
      
      if (!data || data.length === 0) {
        return `${title}\n[No data available]`;
      }

      const max = Math.max(...data.map(d => d.value || 0));
      const min = Math.min(...data.map(d => d.value || 0));
      const range = max - min || 1;

      let chart = `${title}\n`;
      chart += '─'.repeat(width) + '\n';

      data.forEach(item => {
        const value = item.value || 0;
        const normalizedValue = Math.round(((value - min) / range) * (width - 10));
        const bar = '█'.repeat(Math.max(1, normalizedValue));
        const label = (item.label || 'Item').substring(0, 8).padEnd(8);
        chart += `${label} │${bar} ${value}\n`;
      });

      chart += '─'.repeat(width);
      return chart;
    } catch (error) {
      console.error('Chart generation error:', error);
      return 'Chart generation failed';
    }
  }

  /**
   * Create progress indicator for batch operations
   * @param {number} current - Current progress
   * @param {number} total - Total items
   * @param {object} options - Progress options
   * @returns {object} Progress information
   */
  static createProgressIndicator(current, total, options = {}) {
    try {
      const { width = 30, showPercentage = true } = options;
      
      const percentage = Math.round((current / total) * 100);
      const filled = Math.round((current / total) * width);
      const empty = width - filled;
      
      const progressBar = '█'.repeat(filled) + '░'.repeat(empty);
      const progressText = showPercentage ? ` ${percentage}%` : '';
      
      return {
        bar: progressBar,
        text: `${current}/${total}${progressText}`,
        percentage,
        isComplete: current >= total
      };
    } catch (error) {
      console.error('Progress indicator error:', error);
      return {
        bar: '░'.repeat(30),
        text: 'Error',
        percentage: 0,
        isComplete: false
      };
    }
  }

  /**
   * Generate order summary visualization
   * @param {object} orderData - Order data
   * @returns {object} Visual summary
   */
  static generateOrderSummary(orderData) {
    try {
      const items = orderData.items || [];
      const calculations = orderData.calculations || {};
      
      // Create category breakdown
      const categoryData = {};
      items.forEach(item => {
        const category = item.category_name || 'Other';
        if (!categoryData[category]) {
          categoryData[category] = { count: 0, value: 0 };
        }
        categoryData[category].count += item.quantity || 0;
        categoryData[category].value += (item.quantity || 0) * (item.sellingprice || item.price || 0);
      });

      const chartData = Object.entries(categoryData).map(([label, data]) => ({
        label,
        value: data.value
      }));

      const chart = this.generateSimpleChart(chartData, {
        title: 'Order Value by Category',
        width: 50
      });

      return {
        chart,
        summary: {
          totalItems: items.length,
          totalQuantity: items.reduce((sum, item) => sum + (item.quantity || 0), 0),
          totalValue: calculations.grandTotal || orderData.total || 0,
          categories: Object.keys(categoryData).length
        }
      };
    } catch (error) {
      console.error('Order summary generation error:', error);
      return {
        chart: 'Summary generation failed',
        summary: {
          totalItems: 0,
          totalQuantity: 0,
          totalValue: 0,
          categories: 0
        }
      };
    }
  }

  /**
   * Create reusable header component
   * @param {object} options - Header options
   * @returns {object} Header component data
   */
  static createHeaderComponent(options = {}) {
    const {
      companyName = 'EverOn Energies',
      tagline = 'Professional Energy Solutions',
      primaryColor = '#E85D2E',
      style = 'modern'
    } = options;

    return {
      companyName,
      tagline,
      primaryColor,
      style,
      logo: {
        text: companyName,
        style: {
          fontSize: style === 'formal' ? '28px' : '32px',
          fontWeight: 'bold',
          color: primaryColor
        }
      },
      taglineStyle: {
        fontSize: '14px',
        color: style === 'minimal' ? '#666666' : '#888888',
        fontStyle: style === 'formal' ? 'normal' : 'italic'
      }
    };
  }

  /**
   * Create reusable footer component
   * @param {object} options - Footer options
   * @returns {object} Footer component data
   */
  static createFooterComponent(options = {}) {
    const {
      companyName = 'EverOn Energies',
      year = new Date().getFullYear(),
      contactInfo = 'Professional Energy Solutions',
      style = 'modern'
    } = options;

    return {
      copyright: `© ${year} ${companyName}. All rights reserved.`,
      contactInfo,
      disclaimer: 'This is an automatically generated document.',
      style: {
        fontSize: '10px',
        color: style === 'minimal' ? '#999999' : '#666666',
        textAlign: 'center'
      }
    };
  }

  /**
   * Generate template versioning information
   * @param {string} templateType - Type of template
   * @param {string} version - Template version
   * @returns {object} Version information
   */
  static generateVersionInfo(templateType, version = '1.0.0') {
    return {
      templateType,
      version,
      generatedAt: new Date().toISOString(),
      generator: 'EverOn Energies Template Engine',
      compatibility: {
        minVersion: '1.0.0',
        maxVersion: '2.0.0'
      }
    };
  }

  /**
   * Create visual separator elements
   * @param {string} type - Type of separator
   * @param {object} options - Separator options
   * @returns {string} Separator element
   */
  static createSeparator(type = 'line', options = {}) {
    const { width = 50, character = '─', style = 'solid' } = options;

    switch (type) {
      case 'line':
        return character.repeat(width);
      case 'double':
        return '═'.repeat(width);
      case 'dotted':
        return '·'.repeat(width);
      case 'dashed':
        return '- '.repeat(width / 2);
      default:
        return '─'.repeat(width);
    }
  }

  /**
   * Generate color palette for templates
   * @param {string} baseColor - Base color hex
   * @returns {object} Color palette
   */
  static generateColorPalette(baseColor = '#E85D2E') {
    // Simple color palette generation
    return {
      primary: baseColor,
      secondary: '#2196F3',
      accent: '#4CAF50',
      success: '#4CAF50',
      warning: '#FF9800',
      error: '#F44336',
      text: '#333333',
      textLight: '#666666',
      background: '#FFFFFF',
      backgroundLight: '#F8F9FA',
      border: '#E0E0E0'
    };
  }
}

module.exports = VisualEnhancementService;