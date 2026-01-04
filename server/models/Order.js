const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Order {
  // Create a new order with items
  static async create(orderData) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const {
        dealerCode,
        items,
        subtotal,
        totalDiscount,
        total,
        orderReference,
        specialNotes = null
      } = orderData;

      // Check product availability and reduce quantities
      for (const item of items) {
        
        // Check current product quantity
        const productCheck = await client.query(
          'SELECT quantity, name FROM products WHERE id = $1 AND is_active = true',
          [item.productId]
        );
        
        if (productCheck.rows.length === 0) {
          throw new Error(`Product with ID ${item.productId} not found or inactive`);
        }
        
        const currentQuantity = productCheck.rows[0].quantity;
        const productName = productCheck.rows[0].name;
        
        if (currentQuantity < item.quantity) {
          throw new Error(`Insufficient stock for product "${productName}". Available: ${currentQuantity}, Requested: ${item.quantity}`);
        }
        
        // Reduce product quantity
        const newQuantity = currentQuantity - item.quantity;
        await client.query(
          'UPDATE products SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [newQuantity, item.productId]
        );
        
      }

      // Create the main order
      const orderId = uuidv4();
      const orderQuery = `
        INSERT INTO orders (
          orderid, dealercode, subtotal, totaldiscount, total, 
          orderreference, status, specialnotes, createdat, submittedat
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
        RETURNING *
      `;
      
      const orderValues = [
        orderId,
        dealerCode,
        subtotal,
        totalDiscount,
        total,
        orderReference,
        'submitted',
        specialNotes
      ];
      
      const orderResult = await client.query(orderQuery, orderValues);
      
      // Create order items
      for (const item of items) {
        const orderItemId = uuidv4();
        const itemQuery = `
          INSERT INTO orderitems (
            orderitemsid, orderid, productid, sellingprice, quantity, 
            linetotal, discountamount, createdat
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
        `;
        
        const itemValues = [
          orderItemId,
          orderId,
          item.productId,
          item.unitPrice,
          item.quantity,
          item.finalPrice,
          item.discountAmount
        ];
        
        await client.query(itemQuery, itemValues);
      }
      
      await client.query('COMMIT');
      
      return {
        orderId,
        ...orderResult.rows[0]
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error creating order:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Get order by ID with items
  static async findById(orderId) {
    try {
      const orderQuery = `
        SELECT 
          o.*,
          u.username as dealer_username,
          u.email as dealer_email,
          u.full_name as dealer_name
        FROM orders o
        LEFT JOIN users u ON o.dealercode = u.userid
        WHERE o.orderid = $1
      `;
      
      const orderResult = await db.pool.query(orderQuery, [orderId]);
      
      if (orderResult.rows.length === 0) {
        return null;
      }
      
      const order = orderResult.rows[0];
      
      // Get order items
      const itemsQuery = `
        SELECT 
          oi.*,
          p.name as product_name,
          p.category_id,
          p.gst as gst_percentage,
          pc.productcategoryname as category_name
        FROM orderitems oi
        LEFT JOIN products p ON oi.productid = p.id
        LEFT JOIN productcategories pc ON p.category_id = pc.productcategoryid
        WHERE oi.orderid = $1
        ORDER BY oi.createdat
      `;
      
      const itemsResult = await db.pool.query(itemsQuery, [orderId]);
      order.items = itemsResult.rows;
      
      // Calculate total GST amount
      let totalGST = 0;
      if (order.items && order.items.length > 0) {
        totalGST = order.items.reduce((sum, item) => {
          const gstPercentage = parseFloat(item.gst_percentage) || 0;
          const lineTotal = parseFloat(item.linetotal) || 0;
          const gstAmount = (lineTotal * gstPercentage) / 100;
          return sum + gstAmount;
        }, 0);
      }
      order.total_gst = totalGST;
      
      return order;
      
    } catch (error) {
      console.error('Error fetching order:', error);
      throw error;
    }
  }

  // Get all orders with pagination and search
  static async findAll(limit = 50, offset = 0, search = '') {
    try {
      let whereClause = '';
      let queryParams = [];
      let paramIndex = 1;

      // Build search conditions
      if (search) {
        whereClause = `WHERE (
          o.orderreference ILIKE $${paramIndex} OR 
          u.full_name ILIKE $${paramIndex} OR 
          u.username ILIKE $${paramIndex} OR 
          u.email ILIKE $${paramIndex}
        )`;
        queryParams.push(`%${search}%`);
        paramIndex++;
      }

      const query = `
        SELECT 
          o.*,
          u.username as dealer_username,
          u.email as dealer_email,
          u.full_name as dealer_name,
          COUNT(oi.orderitemsid) as item_count
        FROM orders o
        LEFT JOIN users u ON o.dealercode = u.userid
        LEFT JOIN orderitems oi ON o.orderid = oi.orderid
        ${whereClause}
        GROUP BY o.orderid, u.username, u.email, u.full_name
        ORDER BY o.createdat DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
      
      queryParams.push(limit, offset);
      const result = await db.pool.query(query, queryParams);
      return result.rows;
      
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  }

  // Get total count of orders for pagination
  static async getTotalCount(search = '') {
    try {
      let whereClause = '';
      let queryParams = [];

      if (search) {
        whereClause = `WHERE (
          o.orderreference ILIKE $1 OR 
          u.full_name ILIKE $1 OR 
          u.username ILIKE $1 OR 
          u.email ILIKE $1
        )`;
        queryParams.push(`%${search}%`);
      }

      const query = `
        SELECT COUNT(DISTINCT o.orderid) as total
        FROM orders o
        LEFT JOIN users u ON o.dealercode = u.userid
        ${whereClause}
      `;
      
      const result = await db.pool.query(query, queryParams);
      return parseInt(result.rows[0].total);
      
    } catch (error) {
      console.error('Error getting orders count:', error);
      throw error;
    }
  }

  // Update order status
  static async updateStatus(orderId, status) {
    try {
      const query = `
        UPDATE orders 
        SET status = $1, updatedat = NOW()
        WHERE orderid = $2
        RETURNING *
      `;
      
      const result = await db.pool.query(query, [status, orderId]);
      return result.rows[0];
      
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  }

  // Delete order and its items
  static async delete(orderId) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get order items before deletion to restore inventory
      const orderItemsResult = await client.query(`
        SELECT oi.productid, oi.quantity, p.name as product_name
        FROM orderitems oi
        JOIN products p ON oi.productid = p.id
        WHERE oi.orderid = $1
      `, [orderId]);
      
      const orderItems = orderItemsResult.rows;
      
      // Restore product quantities
      for (const item of orderItems) {
        // Get current product quantity
        const productResult = await client.query(
          'SELECT quantity FROM products WHERE id = $1',
          [item.productid]
        );
        
        if (productResult.rows.length > 0) {
          const currentQuantity = productResult.rows[0].quantity;
          const newQuantity = currentQuantity + item.quantity;
          
          // Restore product quantity
          await client.query(
            'UPDATE products SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [newQuantity, item.productid]
          );
          
        }
      }
      
      // Delete order items first
      await client.query('DELETE FROM orderitems WHERE orderid = $1', [orderId]);
      
      // Delete order
      const result = await client.query('DELETE FROM orders WHERE orderid = $1 RETURNING *', [orderId]);
      
      await client.query('COMMIT');
      return result.rows[0];
      
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Error deleting order:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  // Update order details
  static async update(orderId, updateData) {
    try {
      const { specialNotes, status } = updateData;
      
      const query = `
        UPDATE orders 
        SET specialnotes = $1, status = $2, updatedat = NOW()
        WHERE orderid = $3
        RETURNING *
      `;
      
      const result = await db.pool.query(query, [specialNotes, status, orderId]);
      return result.rows[0];
      
    } catch (error) {
      console.error('Error updating order:', error);
      throw error;
    }
  }

  // Get orders by multiple IDs for export
  static async findByIds(orderIds) {
    try {
      if (!orderIds || orderIds.length === 0) {
        return [];
      }

      const placeholders = orderIds.map((_, index) => `$${index + 1}`).join(',');
      
      const query = `
        SELECT 
          o.*,
          u.username as dealer_username,
          u.email as dealer_email,
          u.full_name as dealer_name,
          COUNT(oi.orderitemsid) as item_count
        FROM orders o
        LEFT JOIN users u ON o.dealercode = u.userid
        LEFT JOIN orderitems oi ON o.orderid = oi.orderid
        WHERE o.orderid IN (${placeholders})
        GROUP BY o.orderid, u.username, u.email, u.full_name
        ORDER BY o.createdat DESC
      `;
      
      const result = await db.pool.query(query, orderIds);
      return result.rows;
      
    } catch (error) {
      console.error('Error fetching orders by IDs:', error);
      throw error;
    }
  }
}

module.exports = Order;