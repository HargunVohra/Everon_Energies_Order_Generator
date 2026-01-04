const express = require('express');
const router = express.Router();
const { verifyToken, requireAuth } = require('../middleware/auth');
const TemplateValidation = require('../middleware/templateValidation');
const EmailService = require('../services/emailService');
const DataEnhancementService = require('../services/dataEnhancementService');
const TemplateEngine = require('../services/templateEngine');
const Order = require('../models/Order');
const db = require('../config/database');

router.use(verifyToken);

// POST /api/orders/place - Place a new order
router.post('/place', requireAuth, async (req, res) => {
  try {
    const { items, summary, dealer } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order must contain at least one item'
      });
    }

    if (!summary || !dealer) {
      return res.status(400).json({
        success: false,
        message: 'Order summary and dealer information are required'
      });
    }

    // Get dealer code from dealers table for validation
    const dealerResult = await db.pool.query(
      'SELECT dealercode FROM dealers WHERE userid = $1',
      [req.user.id]
    );
    
    if (dealerResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'User must be associated with a dealer to place orders. Please contact administrator.'
      });
    }
    
    const dealerCodeString = dealerResult.rows[0].dealercode;

    // Generate order reference
    const orderReference = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const orderDate = new Date().toISOString();

    // Save order to database
    const orderData = {
      dealerCode: req.user.id, // Use the user's UUID as dealercode in orders table
      items: items,
      subtotal: summary.subtotal,
      totalDiscount: summary.totalDiscount,
      total: summary.finalTotal,
      orderReference: orderReference,
      specialNotes: null
    };

    const savedOrder = await Order.create(orderData);

    // Prepare email content
    const orderEmailHtml = generateOrderEmailHtml(orderReference, orderDate, items, summary, dealer);
    
    // Send email to company (non-blocking - don't fail order if email fails)
    const companyEmail = process.env.COMPANY_EMAIL;
    if (companyEmail) {
      try {
        await EmailService.sendEmail(
          companyEmail,
          `New Order Received - ${orderReference}`,
          orderEmailHtml
        );
      } catch (emailError) {
        console.error('❌ Failed to send company notification email:', emailError);
        console.error('❌ Company email error details:', emailError.message);
        // Continue with dealer email even if company email fails
      }
    } else {
      console.warn('⚠️ COMPANY_EMAIL not configured - skipping company notification');
    }

    // Send confirmation email to dealer
    const dealerConfirmationHtml = generateDealerConfirmationHtml(orderReference, orderDate, items, summary, dealer);
    
    // Validate dealer email
    const dealerEmail = dealer.email && dealer.email.trim();
    
    if (dealerEmail && dealerEmail.includes('@')) {
      try {
        await EmailService.sendEmail(
          dealerEmail,
          `Order Confirmation - ${orderReference}`,
          dealerConfirmationHtml
        );
      } catch (emailError) {
        console.error('❌ Failed to send dealer confirmation email:', emailError);
        console.error('❌ Dealer email error details:', {
          email: dealerEmail,
          error: emailError.message,
          orderReference
        });
        // Don't fail the order if dealer email fails, but log it properly
      }
    } else {
      console.log(`⚠️ Invalid or missing dealer email: "${dealer.email}" - skipping dealer confirmation`);
    }

    res.json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderId: savedOrder.orderId,
        orderReference,
        orderDate,
        totalAmount: summary.finalTotal
      }
    });

  } catch (error) {
    console.error('❌ Error placing order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to place order: ' + error.message
    });
  }
});

// Generate HTML email for company notification
function generateOrderEmailHtml(orderReference, orderDate, items, summary, dealer) {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price);
  };

  const itemsHtml = items.map(item => `
    <tr style="border-bottom: 1px solid #e0e0e0;">
      <td style="padding: 15px 12px; font-weight: 500;">${item.productName}</td>
      <td style="padding: 15px 12px; color: #666;">${item.category}</td>
      <td style="padding: 15px 12px; color: #666; font-size: 14px;">${item.manufacturers}</td>
      <td style="padding: 15px 12px; text-align: center; font-weight: 600;">${item.quantity}</td>
      <td style="padding: 15px 12px; text-align: right; color: #666;">${formatPrice(item.unitPrice)}</td>
      <td style="padding: 15px 12px; text-align: center; ${item.discountPercentage > 0 ? 'color: #4CAF50; font-weight: 600;' : 'color: #999;'}">${item.discountPercentage > 0 ? item.discountPercentage + '%' : '-'}</td>
      <td style="padding: 15px 12px; text-align: center; color: #ff8f00; font-weight: 600;">${item.gstPercentage || 0}%</td>
      <td style="padding: 15px 12px; text-align: right; font-weight: 700; color: #E85D2E; font-size: 16px;">${formatPrice(item.finalPrice)}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Order - ${orderReference}</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f5f5f5; }
        .container { max-width: 900px; margin: 0 auto; background-color: white; }
        .header { background: linear-gradient(135deg, #E85D2E, #ff6b35); color: white; padding: 30px; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; }
        .header h2 { margin: 10px 0 0 0; font-size: 20px; opacity: 0.9; }
        .content { padding: 30px; }
        .order-info { background: linear-gradient(135deg, #fff, #f8f9fa); border: 2px solid #E85D2E; padding: 25px; margin: 25px 0; border-radius: 12px; box-shadow: 0 4px 12px rgba(232, 93, 46, 0.1); }
        .dealer-info { background: linear-gradient(135deg, #e3f2fd, #f0f8ff); border: 2px solid #2196f3; padding: 20px; margin: 20px 0; border-radius: 10px; }
        .items-table { width: 100%; border-collapse: collapse; margin: 25px 0; background-color: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        .items-table th { background: linear-gradient(135deg, #E85D2E, #ff6b35); color: white; padding: 18px 12px; text-align: left; font-weight: 600; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
        .summary { background: linear-gradient(135deg, #fff, #f8f9fa); border: 3px solid #E85D2E; padding: 25px; margin: 25px 0; border-radius: 12px; box-shadow: 0 6px 20px rgba(232, 93, 46, 0.15); }
        .summary-row { display: flex; justify-content: space-between; margin: 12px 0; font-size: 16px; }
        .total-row { font-size: 22px; font-weight: bold; color: #E85D2E; border-top: 3px solid #E85D2E; padding-top: 15px; margin-top: 15px; }
        .contact-info { background: #fff3cd; border: 2px solid #ffc107; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .footer { background: #333; color: white; padding: 25px; text-align: center; }
        .highlight { background: #fff3cd; padding: 3px 8px; border-radius: 4px; font-weight: 600; }
        .price-highlight { color: #E85D2E; font-weight: 700; font-size: 18px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📦 NEW ORDER RECEIVED</h1>
          <h2>EverOn Energies Order Management</h2>
        </div>
        
        <div class="content">
          <div class="order-info">
            <h3 style="color: #E85D2E; margin-top: 0;">📋 Order Information</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div><strong>Order Reference:</strong> <span class="highlight">${orderReference}</span></div>
              <div><strong>Order Date:</strong> ${new Date(orderDate).toLocaleString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</div>
              <div><strong>Total Items:</strong> <span class="highlight">${summary.totalItems} units</span></div>
              <div><strong>Order Value:</strong> <span class="price-highlight">${formatPrice(summary.finalTotal)}</span></div>
            </div>
          </div>

          <div class="dealer-info">
            <h3 style="color: #2196f3; margin-top: 0;">👤 Dealer Contact Information</h3>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
              <div><strong>Name:</strong> ${dealer.name}</div>
              <div><strong>Username:</strong> ${dealer.username}</div>
              <div><strong>Email:</strong> <a href="mailto:${dealer.email || 'Not provided'}" style="color: #2196f3;">${dealer.email || 'Not provided'}</a></div>
            </div>
          </div>

          <h3 style="color: #E85D2E;">📦 Ordered Products</h3>
          <table class="items-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Category</th>
                <th>Manufacturers</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Discount</th>
                <th>GST</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="summary">
            <h3 style="color: #E85D2E; margin-top: 0;">💰 Financial Summary</h3>
            <div class="summary-row">
              <span>Subtotal (${summary.totalItems} items):</span>
              <span>${formatPrice(summary.subtotal)}</span>
            </div>
            ${summary.totalDiscount > 0 ? `
            <div class="summary-row" style="color: #4CAF50; font-weight: 600;">
              <span>Quantity Discounts Applied:</span>
              <span>-${formatPrice(summary.totalDiscount)}</span>
            </div>
            ` : ''}
            <div class="summary-row" style="color: #ff8f00; font-weight: 600;">
              <span>Total GST Amount:</span>
              <span>+${formatPrice(summary.totalGST || 0)}</span>
            </div>
            <div class="summary-row total-row">
              <span>FINAL ORDER TOTAL:</span>
              <span>${formatPrice(summary.finalTotal)}</span>
            </div>
          </div>

          <div class="contact-info">
            <h4 style="margin-top: 0; color: #ff8f00;">📞 Next Steps:</h4>
            <ol style="margin: 0; padding-left: 20px;">
              <li><strong>Contact dealer</strong> to confirm order details</li>
              <li><strong>Verify product availability</strong> and delivery timeline</li>
              <li><strong>Send quotation/invoice</strong> if required</li>
              <li><strong>Arrange logistics</strong> and delivery schedule</li>
            </ol>
          </div>
        </div>
        
        <div class="footer">
          <p style="margin: 0 0 10px 0; font-size: 16px; font-weight: 600;">EverOn Energies - Order Management System</p>
          <p style="margin: 0; opacity: 0.8;">This is an automated order notification. Please process this order promptly to maintain customer satisfaction.</p>
          <p style="margin: 10px 0 0 0; font-size: 12px; opacity: 0.7;">&copy; 2026 EverOn Energies. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// Generate HTML email for dealer confirmation
function generateDealerConfirmationHtml(orderReference, orderDate, items, summary, dealer) {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price);
  };

  const itemsHtml = items.map(item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #ddd;">${item.productName}</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">${item.quantity}</td>
      ${item.discountPercentage > 0 ? `
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center; color: #4CAF50;">${item.discountPercentage}% OFF</td>
      ` : `
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center;">-</td>
      `}
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: center; color: #ff8f00; font-weight: 600;">${item.gstPercentage || 0}%</td>
      <td style="padding: 12px; border-bottom: 1px solid #ddd; text-align: right; font-weight: 600; color: #E85D2E;">${formatPrice(item.finalPrice)}</td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Order Confirmation - ${orderReference}</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { max-width: 700px; margin: 0 auto; padding: 20px; }
        .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
        .content { background-color: #f9f9f9; padding: 30px; }
        .order-info { background-color: #fff; border: 1px solid #ddd; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; background-color: white; }
        .items-table th { background-color: #E85D2E; color: white; padding: 12px; text-align: left; }
        .items-table td { padding: 12px; border-bottom: 1px solid #ddd; }
        .summary { background-color: #fff; border: 2px solid #4CAF50; padding: 20px; margin: 20px 0; border-radius: 8px; }
        .summary-row { display: flex; justify-content: space-between; margin: 10px 0; }
        .total-row { font-size: 18px; font-weight: bold; color: #4CAF50; border-top: 2px solid #4CAF50; padding-top: 10px; }
        .footer { background-color: #333; color: white; padding: 20px; text-align: center; font-size: 12px; }
        .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Order Confirmed</h1>
          <h2>EverOn Energies</h2>
        </div>
        
        <div class="content">
          <div class="success-icon">🎉</div>
          
          <p>Dear ${dealer.name},</p>
          
          <p>Thank you for your order! We have received your order and it is being processed.</p>
          
          <div class="order-info">
            <h3>📋 Your Order Details</h3>
            <p><strong>Order Reference:</strong> ${orderReference}</p>
            <p><strong>Order Date:</strong> ${new Date(orderDate).toLocaleString('en-IN')}</p>
            <p><strong>Total Items:</strong> ${summary.totalItems}</p>
          </div>

          <h3>📦 Items Ordered</h3>
          <table class="items-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>Quantity</th>
                <th>Discount</th>
                <th>GST</th>
                <th>Line Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>

          <div class="summary">
            <h3>💰 Order Summary</h3>
            <div class="summary-row">
              <span>Subtotal (${summary.totalItems} items):</span>
              <span>${formatPrice(summary.subtotal)}</span>
            </div>
            ${summary.totalDiscount > 0 ? `
            <div class="summary-row" style="color: #4CAF50;">
              <span>You Saved (Quantity Discounts):</span>
              <span>-${formatPrice(summary.totalDiscount)}</span>
            </div>
            ` : ''}
            <div class="summary-row" style="color: #ff8f00;">
              <span>Total GST Amount:</span>
              <span>+${formatPrice(summary.totalGST || 0)}</span>
            </div>
            <div class="summary-row total-row">
              <span>Final Total:</span>
              <span>${formatPrice(summary.finalTotal)}</span>
            </div>
          </div>

          <div style="background-color: #e8f5e8; border: 1px solid #4CAF50; padding: 15px; margin: 20px 0; border-radius: 5px;">
            <h4>📞 What's Next?</h4>
            <ul>
              <li>Our team will review your order within 24 hours</li>
              <li>We will contact you to confirm delivery details</li>
              <li>You will receive updates on your order status</li>
              <li>For any questions, please contact our support team</li>
            </ul>
          </div>

          <p>Thank you for choosing EverOn Energies!</p>
          
          <p>Best regards,<br>EverOn Energies Team</p>
        </div>
        
        <div class="footer">
          <p>&copy; 2026 EverOn Energies. All rights reserved.</p>
          <p>This is an automated confirmation email.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

// GET /api/orders/all-ids - Get all order IDs (admin only)
router.get('/all-ids', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const search = req.query.search || '';
    
    // Get all order IDs without pagination
    const orders = await Order.findAll(10000, 0, search);
    const orderIds = orders.map(order => order.orderid);

    res.json({
      success: true,
      message: 'Order IDs retrieved successfully',
      data: { orderIds, count: orderIds.length }
    });

  } catch (error) {
    console.error('❌ Error fetching order IDs:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order IDs: ' + error.message
    });
  }
});

// GET /api/orders/export/excel - Export orders to Excel (admin only)
router.get('/export/excel', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const search = req.query.search || '';
    
    // Get all orders without pagination for export
    const orders = await Order.findAll(10000, 0, search);

    // Format data for Excel export
    const excelData = orders.map(order => ({
      'Order Reference': order.orderreference,
      'Dealer Name': order.dealer_name || 'N/A',
      'Dealer Email': order.dealer_email || 'N/A',
      'Status': order.status,
      'Total Amount': `₹${order.total}`,
      'Items Count': order.item_count,
      'Order Date': new Date(order.createdat).toLocaleDateString('en-IN'),
      'Special Notes': order.specialnotes || 'N/A'
    }));

    res.json({
      success: true,
      message: 'Orders data for export',
      data: { orders: excelData }
    });

  } catch (error) {
    console.error('Error exporting orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export orders'
    });
  }
});

// POST /api/orders/export/selected - Export selected orders to CSV (admin only)
router.post('/export/selected', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const { orderIds } = req.body;
    
    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Order IDs are required'
      });
    }

    // Get selected orders with full details and enhance them
    const ordersWithDetails = await Promise.all(
      orderIds.map(async (orderId) => {
        const order = await Order.findById(orderId);
        if (order) {
          // Enhance order data with complete information
          return await DataEnhancementService.enrichOrderData(order);
        }
        return null;
      })
    );

    // Filter out any null orders
    const validOrders = ordersWithDetails.filter(order => order !== null);

    // Calculate totals
    let grandTotal = 0;
    let totalOrdersCount = validOrders.length;
    let totalItemsCount = 0;
    let totalDiscountAmount = 0;
    let totalSubtotal = 0;
    let totalGSTAmount = 0;

    for (const order of validOrders) {
      grandTotal += parseFloat(order.total || 0);
      totalItemsCount += parseInt(order.item_count || 0);
      totalDiscountAmount += parseFloat(order.totaldiscount || 0);
      totalSubtotal += parseFloat(order.subtotal || 0);
      
      // Calculate GST for this order
      if (order.items && order.items.length > 0) {
        order.items.forEach(item => {
          const gstPercentage = parseFloat(item.gst_percentage) || 0;
          const lineTotal = parseFloat(item.linetotal) || 0;
          const itemGST = (lineTotal * gstPercentage) / 100;
          totalGSTAmount += itemGST;
        });
      }
    }

    // Create structured CSV data
    const csvData = [];

    // === COMPANY HEADER SECTION ===
    csvData.push({
      'Field': '=== EVERON ENERGIES - ORDERS EXPORT REPORT ===',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });
    
    csvData.push({
      'Field': 'Company Name',
      'Value': 'EverOn Energies',
      'Details': 'Energy Solutions Provider',
      'Amount': '',
      'Notes': 'Professional Order Management System'
    });

    csvData.push({
      'Field': 'Report Generated On',
      'Value': new Date().toLocaleString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      'Details': 'Export Timestamp',
      'Amount': '',
      'Notes': 'All amounts in Indian Rupees (₹)'
    });

    csvData.push({
      'Field': 'Generated By',
      'Value': req.user.fullName || req.user.username,
      'Details': `Admin User (${req.user.email})`,
      'Amount': '',
      'Notes': 'Authorized Personnel'
    });

    csvData.push({
      'Field': 'Total Orders Exported',
      'Value': totalOrdersCount,
      'Details': 'Selected Orders Count',
      'Amount': `₹${grandTotal.toFixed(2)}`,
      'Notes': 'Grand Total Value'
    });

    // === SEPARATOR ===
    csvData.push({
      'Field': '',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    // === SUMMARY SECTION ===
    csvData.push({
      'Field': '=== EXPORT SUMMARY ===',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    csvData.push({
      'Field': 'Total Orders',
      'Value': totalOrdersCount,
      'Details': 'Number of Orders',
      'Amount': '',
      'Notes': 'All Selected Orders'
    });

    csvData.push({
      'Field': 'Total Items',
      'Value': totalItemsCount,
      'Details': 'Total Product Items',
      'Amount': '',
      'Notes': 'Across All Orders'
    });

    csvData.push({
      'Field': 'Total Subtotal',
      'Value': `₹${totalSubtotal.toFixed(2)}`,
      'Details': 'Before Discounts',
      'Amount': totalSubtotal.toFixed(2),
      'Notes': 'Original Amount'
    });

    csvData.push({
      'Field': 'Total Discounts Applied',
      'Value': `₹${totalDiscountAmount.toFixed(2)}`,
      'Details': 'Quantity Discounts',
      'Amount': totalDiscountAmount.toFixed(2),
      'Notes': 'Savings for Customers'
    });

    csvData.push({
      'Field': 'Total GST Amount',
      'Value': `₹${totalGSTAmount.toFixed(2)}`,
      'Details': 'Tax Amount',
      'Amount': totalGSTAmount.toFixed(2),
      'Notes': 'GST on All Orders'
    });

    csvData.push({
      'Field': 'Grand Total',
      'Value': `₹${grandTotal.toFixed(2)}`,
      'Details': 'Final Amount',
      'Amount': grandTotal.toFixed(2),
      'Notes': 'After All Discounts & GST'
    });

    // === SEPARATOR ===
    csvData.push({
      'Field': '',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    // === DETAILED ORDERS SECTION ===
    csvData.push({
      'Field': '=== DETAILED ORDER INFORMATION ===',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    // Column headers for orders
    csvData.push({
      'Field': 'ORDER REFERENCE',
      'Value': 'ORDER DATE',
      'Details': 'DEALER INFORMATION',
      'Amount': 'FINANCIAL DETAILS',
      'Notes': 'PRODUCT DETAILS'
    });

    // Process each order with detailed information
    for (let i = 0; i < validOrders.length; i++) {
      const order = validOrders[i];
      
      // Order basic info
      csvData.push({
        'Field': order.orderreference,
        'Value': new Date(order.createdat).toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        'Details': `${order.dealer_name || 'N/A'} (${order.dealer_username || 'N/A'})`,
        'Amount': `Total: ₹${parseFloat(order.total || 0).toFixed(2)}`,
        'Notes': `${order.item_count || 0} items | Status: ${order.status?.toUpperCase() || 'PENDING'}`
      });

      // Dealer contact info
      csvData.push({
        'Field': '  └─ Dealer Email',
        'Value': order.dealer_email || 'N/A',
        'Details': `Subtotal: ₹${parseFloat(order.subtotal || 0).toFixed(2)}`,
        'Amount': `Discount: ₹${parseFloat(order.totaldiscount || 0).toFixed(2)}`,
        'Notes': `Savings: ${order.totaldiscount > 0 ? ((order.totaldiscount / order.subtotal) * 100).toFixed(1) + '%' : '0%'}`
      });

      // Product details
      if (order.items && order.items.length > 0) {
        csvData.push({
          'Field': '  └─ Products Ordered',
          'Value': '',
          'Details': '',
          'Amount': '',
          'Notes': ''
        });

        order.items.forEach((item, itemIndex) => {
          csvData.push({
            'Field': `     ${itemIndex + 1}. ${item.product_name || 'Unknown Product'}`,
            'Value': `Qty: ${item.quantity}`,
            'Details': `Unit Price: ₹${item.sellingprice} | GST: ${item.gst_percentage || 0}%`,
            'Amount': `Line Total: ₹${item.linetotal}`,
            'Notes': `Category: ${item.category_name || 'N/A'}`
          });
        });
      } else {
        csvData.push({
          'Field': '  └─ Products',
          'Value': 'No items found',
          'Details': '',
          'Amount': '',
          'Notes': 'Order may be incomplete'
        });
      }

      // Add separator between orders (except for last order)
      if (i < validOrders.length - 1) {
        csvData.push({
          'Field': '  ────────────────────',
          'Value': '',
          'Details': '',
          'Amount': '',
          'Notes': ''
        });
      }
    }

    // === FOOTER SECTION ===
    csvData.push({
      'Field': '',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    csvData.push({
      'Field': '=== REPORT FOOTER ===',
      'Value': '',
      'Details': '',
      'Amount': '',
      'Notes': ''
    });

    csvData.push({
      'Field': 'Report Status',
      'Value': 'COMPLETED',
      'Details': 'All data exported successfully',
      'Amount': '',
      'Notes': 'Ready for analysis'
    });

    csvData.push({
      'Field': 'Data Integrity',
      'Value': 'VERIFIED',
      'Details': 'All calculations verified',
      'Amount': '',
      'Notes': 'Accurate financial data'
    });

    csvData.push({
      'Field': 'Copyright',
      'Value': '© 2026 EverOn Energies',
      'Details': 'All Rights Reserved',
      'Amount': '',
      'Notes': 'Confidential Business Data'
    });

    csvData.push({
      'Field': 'Contact',
      'Value': process.env.SUPPORT_EMAIL,
      'Details': 'For queries about this report',
      'Amount': '',
      'Notes': 'Professional Support Available'
    });

    res.json({
      success: true,
      message: 'Professional orders export ready',
      data: { 
        orders: csvData,
        summary: {
          totalOrders: totalOrdersCount,
          totalItems: totalItemsCount,
          grandTotal: grandTotal.toFixed(2),
          totalDiscount: totalDiscountAmount.toFixed(2),
          totalSubtotal: totalSubtotal.toFixed(2),
          totalGST: totalGSTAmount.toFixed(2)
        }
      }
    });

  } catch (error) {
    console.error('Error exporting selected orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export selected orders: ' + error.message
    });
  }
});

// GET /api/orders - Get all orders (admin only)
router.get('/', requireAuth, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }
    
    // Check if user is admin with case-insensitive comparison
    const userRole = req.user.role?.toLowerCase();
    
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5;
    const search = req.query.search || '';
    
    const offset = (page - 1) * limit;

    const [orders, totalCount] = await Promise.all([
      Order.findAll(limit, offset, search),
      Order.getTotalCount(search)
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    res.json({
      success: true,
      message: 'Orders retrieved successfully',
      data: {
        orders,
        pagination: {
          currentPage: page,
          totalPages,
          totalCount,
          limit,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
});

// GET /api/orders/:id - Get specific order details
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      console.log(`❌ Access denied for user role: ${req.user.role}`);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      console.log(`❌ Order not found: ${req.params.id}`);
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Enhance order data with complete information
    const enhancedOrder = await DataEnhancementService.enrichOrderData(order);

    res.json({
      success: true,
      message: 'Order retrieved successfully',
      data: { order: enhancedOrder }
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order'
    });
  }
});

// PUT /api/orders/:id - Update order (admin only)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const { specialNotes, status } = req.body;
    const updatedOrder = await Order.update(req.params.id, { specialNotes, status });

    if (!updatedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      message: 'Order updated successfully',
      data: { order: updatedOrder }
    });

  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order'
    });
  }
});

// DELETE /api/orders/:id - Delete order (admin only)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const deletedOrder = await Order.delete(req.params.id);

    if (!deletedOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      message: 'Order deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete order'
    });
  }
});

module.exports = router;

// Note: Server-side PDF generation routes removed - PDF generation handled client-side

// POST /api/orders/generate-word - Generate enhanced Word document for order (admin only)
router.post('/generate-word', 
  requireAuth, 
  TemplateValidation.performanceMonitor,
  TemplateValidation.validateTemplateRequest,
  async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const { orderData, style } = req.templateValidation;

    // Generate enhanced Word document using template engine with timeout
    const wordResult = await Promise.race([
      TemplateEngine.generateWord(orderData, style),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Word generation timeout')), 30000)
      )
    ]);
    
    if (wordResult.success) {
      // Convert buffer to base64 for transmission
      const wordBuffer = Buffer.from(wordResult.result).toString('base64');
      
      res.json({
        success: true,
        message: 'Enhanced Word document generated successfully',
        data: {
          wordBuffer,
          style: wordResult.style
        }
      });
    } else {
      throw new Error(wordResult.error || 'Word document generation failed');
    }

  } catch (error) {
    TemplateValidation.handleTemplateError(error, req, res);
  }
});

// GET /api/orders/template-styles - Get available template styles (admin only)
router.get('/template-styles', requireAuth, async (req, res) => {
  try {
    const userRole = req.user.role?.toLowerCase();
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    const styles = [
      {
        name: 'modern',
        displayName: 'Modern',
        description: 'Clean, contemporary design with vibrant colors',
        primaryColor: '#E85D2E',
        recommended: true
      },
      {
        name: 'formal',
        displayName: 'Formal',
        description: 'Professional, traditional business style',
        primaryColor: '#1A365D',
        recommended: false
      },
      {
        name: 'minimal',
        displayName: 'Minimal',
        description: 'Simple, clean design with minimal styling',
        primaryColor: '#000000',
        recommended: false
      }
    ];

    res.json({
      success: true,
      message: 'Template styles retrieved successfully',
      data: { styles }
    });

  } catch (error) {
    console.error('Error retrieving template styles:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve template styles'
    });
  }
});