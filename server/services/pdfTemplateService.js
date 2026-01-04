/**
 * Professional PDF Template Service
 * Note: Server-side PDF generation is not available. 
 * PDF generation is handled client-side using jsPDF.
 */

const CurrencyFormatter = require('../utils/currencyFormatter');

class PDFTemplateService {
  /**
   * Generate professional PDF with enhanced styling
   * Note: This is a placeholder - actual PDF generation happens client-side
   * @param {object} orderData - Order data to render
   * @param {string} style - Style name (modern, formal, minimal)
   * @returns {Promise<Buffer>} PDF buffer
   */
  static async generateProfessionalPDF(orderData, style = 'modern') {
    try {
      // Server-side PDF generation is not implemented
      // PDF generation happens client-side using jsPDF
      throw new Error('Server-side PDF generation not available. Use client-side generation.');
    } catch (error) {
      console.error('PDF generation error:', error);
      throw error;
    }
  }

  /**
   * Get style configuration for the specified style
   * @param {string} styleName - Name of the style
   * @returns {object} Style configuration
   */
  static getStyleConfig(styleName) {
    const styles = {
      modern: {
        colors: {
          primary: [232, 93, 46],    // #E85D2E
          secondary: [33, 150, 243], // #2196F3
          accent: [76, 175, 80],     // #4CAF50
          text: [51, 51, 51],        // #333333
          background: [255, 255, 255], // #FFFFFF
          lightBg: [248, 249, 250],  // #F8F9FA
          success: [76, 175, 80],    // #4CAF50
          warning: [255, 152, 0],    // #FF9800
          error: [244, 67, 54]       // #F44336
        },
        fonts: {
          heading: 'helvetica',
          body: 'helvetica',
          monospace: 'courier'
        },
        spacing: {
          margin: 20,
          padding: 15,
          lineHeight: 1.4
        }
      },
      
      formal: {
        colors: {
          primary: [26, 54, 93],     // #1A365D
          secondary: [232, 93, 46],  // #E85D2E
          accent: [113, 128, 150],   // #718096
          text: [45, 55, 72],        // #2D3748
          background: [255, 255, 255], // #FFFFFF
          lightBg: [247, 250, 252],  // #F7FAFC
          success: [56, 161, 105],   // #38A169
          warning: [237, 137, 54],   // #ED8936
          error: [229, 62, 62]       // #E53E3E
        },
        fonts: {
          heading: 'times',
          body: 'times',
          monospace: 'courier'
        },
        spacing: {
          margin: 25,
          padding: 20,
          lineHeight: 1.5
        }
      },
      
      minimal: {
        colors: {
          primary: [0, 0, 0],        // #000000
          secondary: [232, 93, 46],  // #E85D2E
          accent: [102, 102, 102],   // #666666
          text: [51, 51, 51],        // #333333
          background: [255, 255, 255], // #FFFFFF
          lightBg: [249, 249, 249],  // #F9F9F9
          success: [34, 197, 94],    // #22C55E
          warning: [245, 158, 11],   // #F59E0B
          error: [239, 68, 68]       // #EF4444
        },
        fonts: {
          heading: 'helvetica',
          body: 'helvetica',
          monospace: 'courier'
        },
        spacing: {
          margin: 15,
          padding: 10,
          lineHeight: 1.3
        }
      }
    };

    return styles[styleName] || styles.modern;
  }

  /**
   * Generate HTML template for PDF conversion (if needed in future)
   * @param {object} orderData - Order data to render
   * @param {string} style - Style name
   * @returns {string} HTML template
   */
  static generateHTMLTemplate(orderData, style = 'modern') {
    const styleConfig = this.getStyleConfig(style);
    
    // This could be used with puppeteer or similar for server-side PDF generation
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Order Invoice - ${orderData.orderreference}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
          .header { background-color: rgb(${styleConfig.colors.primary.join(',')}); color: white; padding: 20px; }
          .order-info { margin: 20px 0; }
          .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .items-table th { background-color: rgb(${styleConfig.colors.primary.join(',')}); color: white; }
          .totals { margin-top: 20px; text-align: right; }
          .grand-total { background-color: rgb(${styleConfig.colors.primary.join(',')}); color: white; padding: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>${process.env.COMPANY_NAME}</h1>
          <p>${process.env.COMPANY_TAGLINE}</p>
        </div>
        
        <div class="order-info">
          <h2>Order: ${orderData.orderreference || 'N/A'}</h2>
          <p>Date: ${orderData.createdat ? new Date(orderData.createdat).toLocaleDateString('en-IN') : 'N/A'}</p>
          <p>Dealer: ${orderData.dealer_name || 'N/A'}</p>
        </div>
        
        ${orderData.items && orderData.items.length > 0 ? `
        <table class="items-table">
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${orderData.items.map(item => `
              <tr>
                <td>${item.product_name || 'N/A'}</td>
                <td>${item.quantity || 0}</td>
                <td>${CurrencyFormatter.formatCurrencyForPDF(item.sellingprice || item.price || 0)}</td>
                <td>${CurrencyFormatter.formatCurrencyForPDF((item.quantity || 0) * (item.sellingprice || item.price || 0))}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="totals">
          <div class="grand-total">
            <strong>Grand Total: ${CurrencyFormatter.formatCurrencyForPDF(orderData.total || 0)}</strong>
          </div>
        </div>
        ` : '<p>No items found for this order.</p>'}
        
        <div style="margin-top: 40px; text-align: center; color: #666;">
          <p>This is an automatically generated invoice</p>
          <p>© ${process.env.COMPANY_YEAR} ${process.env.COMPANY_NAME} - All Rights Reserved</p>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = PDFTemplateService;