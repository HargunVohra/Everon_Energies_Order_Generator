/**
 * Data Enhancement Service
 * Fixes missing price and amount data in order exports
 */

const db = require('../config/database');
const CurrencyFormatter = require('../utils/currencyFormatter');

class DataEnhancementService {
  /**
   * Enrich order data with complete product information and calculations
   * @param {object} orderData - The order data to enhance
   * @returns {object} Enhanced order data with complete information
   */
  static async enrichOrderData(orderData) {
    try {
      if (!orderData) {
        throw new Error('Order data is required');
      }

      // Create a deep copy to avoid modifying the original
      const enhancedOrder = JSON.parse(JSON.stringify(orderData));

      // Enrich basic order information
      enhancedOrder.calculations = {
        subtotal: 0,
        discount: enhancedOrder.totaldiscount || 0,
        tax: 0, // Add tax calculation if needed
        grandTotal: enhancedOrder.total || 0
      };

      // Enrich items with complete pricing information
      if (enhancedOrder.items && Array.isArray(enhancedOrder.items)) {
        enhancedOrder.items = await this.enrichOrderItems(enhancedOrder.items);
        
        // Recalculate totals based on enhanced items
        enhancedOrder.calculations = this.calculateOrderTotals(enhancedOrder.items, enhancedOrder.totaldiscount || 0);
      }

      // Ensure all required fields are present
      enhancedOrder.template = {
        style: 'modern',
        generatedAt: new Date(),
        generatedBy: 'system'
      };

      return enhancedOrder;
    } catch (error) {
      console.error('Error enriching order data:', error);
      throw error;
    }
  }

  /**
   * Enrich order items with complete product information
   * @param {array} items - Array of order items
   * @returns {array} Enhanced items with complete information
   */
  static async enrichOrderItems(items) {
    try {
      const enhancedItems = [];

      for (const item of items) {
        const enhancedItem = await this.enrichSingleItem(item);
        enhancedItems.push(enhancedItem);
      }

      return enhancedItems;
    } catch (error) {
      console.error('Error enriching order items:', error);
      throw error;
    }
  }

  /**
   * Enrich a single order item with complete information
   * @param {object} item - Single order item
   * @returns {object} Enhanced item with complete information
   */
  static async enrichSingleItem(item) {
    try {
      const enhancedItem = { ...item };

      // Fetch complete product information if productid is available
      if (item.productid) {
        const productInfo = await this.fetchProductDetails(item.productid);
        if (productInfo) {
          // Merge product information
          enhancedItem.product_name = enhancedItem.product_name || productInfo.name;
          enhancedItem.category_name = enhancedItem.category_name || productInfo.category_name;
          enhancedItem.description = productInfo.description;
          enhancedItem.sku = productInfo.sku || productInfo.id;
          enhancedItem.gst_percentage = productInfo.gst || 0;
        }
      }

      // Fix price field mapping issues
      // The database stores 'sellingprice' but frontend expects 'price'
      if (enhancedItem.sellingprice && !enhancedItem.price) {
        enhancedItem.price = enhancedItem.sellingprice;
      }
      
      // Ensure both fields are available for compatibility
      if (enhancedItem.price && !enhancedItem.sellingprice) {
        enhancedItem.sellingprice = enhancedItem.price;
      }

      // Calculate missing amounts
      const quantity = enhancedItem.quantity || 0;
      const unitPrice = enhancedItem.sellingprice || enhancedItem.price || 0;
      const discountAmount = enhancedItem.discountamount || 0;

      // Calculate line total if missing
      if (!enhancedItem.linetotal) {
        enhancedItem.linetotal = (quantity * unitPrice) - discountAmount;
      }

      // Ensure all numeric fields are properly formatted
      enhancedItem.quantity = parseInt(quantity) || 0;
      enhancedItem.price = parseFloat(unitPrice) || 0;
      enhancedItem.sellingprice = parseFloat(unitPrice) || 0;
      enhancedItem.linetotal = parseFloat(enhancedItem.linetotal) || 0;
      enhancedItem.discountamount = parseFloat(discountAmount) || 0;
      enhancedItem.gst_percentage = parseFloat(enhancedItem.gst_percentage) || 0;

      return enhancedItem;
    } catch (error) {
      console.error('Error enriching single item:', error);
      // Return the original item with basic fixes if enhancement fails
      return {
        ...item,
        price: item.sellingprice || item.price || 0,
        sellingprice: item.sellingprice || item.price || 0,
        quantity: parseInt(item.quantity) || 0,
        linetotal: item.linetotal || ((item.quantity || 0) * (item.sellingprice || item.price || 0)),
        gst_percentage: parseFloat(item.gst_percentage) || 0
      };
    }
  }

  /**
   * Fetch complete product details from database
   * @param {string} productId - Product ID
   * @returns {object|null} Product details or null if not found
   */
  static async fetchProductDetails(productId) {
    try {
      const query = `
        SELECT 
          p.*,
          pc.productcategoryname as category_name
        FROM products p
        LEFT JOIN productcategories pc ON p.category_id = pc.productcategoryid
        WHERE p.id = $1
      `;
      
      const result = await db.pool.query(query, [productId]);
      
      if (result.rows.length > 0) {
        return result.rows[0];
      }
      
      return null;
    } catch (error) {
      console.error('Error fetching product details:', error);
      return null;
    }
  }

  /**
   * Calculate order totals from items
   * @param {array} items - Array of order items
   * @param {number} totalDiscount - Total discount amount
   * @returns {object} Calculated totals
   */
  static calculateOrderTotals(items, totalDiscount = 0) {
    try {
      let subtotal = 0;
      let itemDiscounts = 0;
      let totalGST = 0;

      items.forEach(item => {
        const quantity = item.quantity || 0;
        const unitPrice = item.sellingprice || item.price || 0;
        const itemDiscount = item.discountamount || 0;
        const gstPercentage = parseFloat(item.gst_percentage) || 0;
        
        const lineSubtotal = quantity * unitPrice;
        const lineTotal = lineSubtotal - itemDiscount;
        const lineGST = (lineTotal * gstPercentage) / 100;
        
        subtotal += lineSubtotal;
        itemDiscounts += itemDiscount;
        totalGST += lineGST;
      });

      const totalDiscountAmount = totalDiscount || itemDiscounts;
      const grandTotal = subtotal - totalDiscountAmount + totalGST;

      return {
        subtotal: subtotal,
        discount: totalDiscountAmount,
        gst: totalGST,
        tax: totalGST, // Keep for backward compatibility
        grandTotal: Math.max(0, grandTotal) // Ensure non-negative total
      };
    } catch (error) {
      console.error('Error calculating order totals:', error);
      return {
        subtotal: 0,
        discount: 0,
        gst: 0,
        tax: 0,
        grandTotal: 0
      };
    }
  }

  /**
   * Validate order data completeness
   * @param {object} orderData - Order data to validate
   * @returns {object} Validation result with missing fields
   */
  static validateOrderData(orderData) {
    const validation = {
      isValid: true,
      missingFields: [],
      warnings: []
    };

    try {
      // Check required order fields
      const requiredOrderFields = ['orderid', 'orderreference', 'total'];
      requiredOrderFields.forEach(field => {
        if (!orderData[field]) {
          validation.missingFields.push(`order.${field}`);
          validation.isValid = false;
        }
      });

      // Check items
      if (!orderData.items || !Array.isArray(orderData.items) || orderData.items.length === 0) {
        validation.missingFields.push('order.items');
        validation.isValid = false;
      } else {
        // Validate each item
        orderData.items.forEach((item, index) => {
          const requiredItemFields = ['productid', 'quantity'];
          requiredItemFields.forEach(field => {
            if (!item[field]) {
              validation.missingFields.push(`item[${index}].${field}`);
              validation.isValid = false;
            }
          });

          // Check for price information
          if (!item.sellingprice && !item.price) {
            validation.warnings.push(`item[${index}] missing price information`);
          }

          // Check for line total
          if (!item.linetotal) {
            validation.warnings.push(`item[${index}] missing line total`);
          }
        });
      }

      return validation;
    } catch (error) {
      console.error('Error validating order data:', error);
      return {
        isValid: false,
        missingFields: ['validation_error'],
        warnings: [error.message]
      };
    }
  }

  /**
   * Enrich multiple orders for batch processing
   * @param {array} orders - Array of orders to enhance
   * @returns {array} Enhanced orders
   */
  static async enrichMultipleOrders(orders) {
    try {
      const enhancedOrders = [];

      for (const order of orders) {
        try {
          const enhancedOrder = await this.enrichOrderData(order);
          enhancedOrders.push(enhancedOrder);
        } catch (error) {
          console.error(`Error enriching order ${order.orderid}:`, error);
          // Add the original order with basic fixes
          enhancedOrders.push({
            ...order,
            calculations: this.calculateOrderTotals(order.items || [], order.totaldiscount || 0)
          });
        }
      }

      return enhancedOrders;
    } catch (error) {
      console.error('Error enriching multiple orders:', error);
      throw error;
    }
  }
}

module.exports = DataEnhancementService;