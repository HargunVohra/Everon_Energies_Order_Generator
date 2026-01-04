const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { verifyToken, requireAuth, requireAdmin } = require('../middleware/auth');

// Apply authentication middleware to all dashboard routes
router.use(verifyToken);
router.use(requireAuth);
router.use(requireAdmin);

// Helper function to get IST date
function getISTDate(year, month = null, date = null) {
  // Create date in IST timezone (UTC+5:30)
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC+5:30
  
  if (year && month && date) {
    // Create specific date in IST
    const utcDate = new Date(Date.UTC(year, month - 1, date));
    return new Date(utcDate.getTime() + istOffset);
  } else if (year && month) {
    // Create first day of month in IST
    const utcDate = new Date(Date.UTC(year, month - 1, 1));
    return new Date(utcDate.getTime() + istOffset);
  } else if (year) {
    // Create first day of year in IST
    const utcDate = new Date(Date.UTC(year, 0, 1));
    return new Date(utcDate.getTime() + istOffset);
  } else {
    // Current date in IST
    return new Date(now.getTime() + istOffset);
  }
}

// Helper function to get current IST date components
function getCurrentISTComponents() {
  const istDate = getISTDate();
  return {
    year: istDate.getUTCFullYear(),
    month: istDate.getUTCMonth() + 1,
    date: istDate.getUTCDate()
  };
}

// GET /api/dashboard/analytics - Get dashboard analytics
router.get('/analytics', async (req, res) => {
  try {
    const { year, month, date } = req.query;

    if (year || month || date) {
      // Custom date analytics - return only relevant data
      const customYear = year ? parseInt(year) : new Date().getFullYear();
      const customMonth = month ? parseInt(month) : null;
      const customDate = date ? parseInt(date) : null;
      
      let analyticsData;
      
      if (customDate && customMonth) {
        // Specific date - return only that date's data
        analyticsData = await getSpecificDateAnalytics(customYear, customMonth, customDate);
        
        res.json({
          success: true,
          data: {
            today: analyticsData, // Use 'today' field for the selected date
            month: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            year: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            isCustom: true,
            dateType: 'date'
          }
        });
      } else if (customMonth) {
        // Month analytics - return only that month's data
        analyticsData = await getMonthAnalytics(customYear, customMonth);
        
        res.json({
          success: true,
          data: {
            today: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            month: {
              ...analyticsData,
              period: `${getMonthName(customMonth)} ${customYear}`
            },
            year: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            isCustom: true,
            dateType: 'month'
          }
        });
      } else {
        // Year analytics - return only that year's data
        analyticsData = await getYearAnalytics(customYear);
        
        res.json({
          success: true,
          data: {
            today: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            month: { totalOrders: 0, mostOrderedDealer: null, mostSellingManufacturer: null, mostSellingProduct: null },
            year: {
              ...analyticsData,
              period: customYear.toString()
            },
            isCustom: true,
            dateType: 'year'
          }
        });
      }
    } else {
      // Default analytics (today, this month, this year)
      const todayAnalytics = await getTodayAnalytics();
      const monthAnalytics = await getMonthAnalytics();
      const yearAnalytics = await getYearAnalytics();
      
      const istComponents = getCurrentISTComponents();

      res.json({
        success: true,
        data: {
          today: todayAnalytics,
          month: {
            ...monthAnalytics,
            period: `${getMonthName(istComponents.month)} ${istComponents.year}`
          },
          year: {
            ...yearAnalytics,
            period: istComponents.year.toString()
          },
          isCustom: false
        }
      });
    }

  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get dashboard analytics',
      code: 'DASHBOARD_ANALYTICS_ERROR'
    });
  }
});

// Helper function to get today's analytics
async function getTodayAnalytics() {
  try {
    const istComponents = getCurrentISTComponents();
    const todayStart = new Date(Date.UTC(istComponents.year, istComponents.month - 1, istComponents.date));
    const todayEnd = new Date(Date.UTC(istComponents.year, istComponents.month - 1, istComponents.date + 1));

    // Total orders today
    const totalOrdersResult = await db.pool.query(`
      SELECT COUNT(*) as count
      FROM orders 
      WHERE createdat >= $1 AND createdat < $2
    `, [todayStart, todayEnd]);

    // Most ordered dealer today
    const mostOrderedDealerResult = await db.pool.query(`
      SELECT u.full_name, u.username, COUNT(o.orderid) as order_count
      FROM orders o
      JOIN users u ON o.dealercode = u.userid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY u.userid, u.full_name, u.username
      ORDER BY order_count DESC
      LIMIT 1
    `, [todayStart, todayEnd]);

    // Most selling manufacturer today
    const mostSellingManufacturerResult = await db.pool.query(`
      SELECT m.name as manufacturer, COUNT(oi.orderitemsid) as item_count, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [todayStart, todayEnd]);

    // Most selling product today
    const mostSellingProductResult = await db.pool.query(`
      SELECT p.name, m.name as manufacturer, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY p.id, p.name, m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [todayStart, todayEnd]);

    return {
      totalOrders: parseInt(totalOrdersResult.rows[0]?.count || 0),
      mostOrderedDealer: mostOrderedDealerResult.rows[0] || null,
      mostSellingManufacturer: mostSellingManufacturerResult.rows[0] || null,
      mostSellingProduct: mostSellingProductResult.rows[0] || null
    };
  } catch (error) {
    console.error('Error getting today analytics:', error);
    throw error;
  }
}

// Helper function to get month analytics
async function getMonthAnalytics(year = null, month = null) {
  try {
    const istComponents = getCurrentISTComponents();
    const targetYear = year || istComponents.year;
    const targetMonth = month || istComponents.month;
    
    const monthStart = new Date(Date.UTC(targetYear, targetMonth - 1, 1));
    const monthEnd = new Date(Date.UTC(targetYear, targetMonth, 1));

    // Total orders this month
    const totalOrdersResult = await db.pool.query(`
      SELECT COUNT(*) as count
      FROM orders 
      WHERE createdat >= $1 AND createdat < $2
    `, [monthStart, monthEnd]);

    // Most ordered dealer this month
    const mostOrderedDealerResult = await db.pool.query(`
      SELECT u.full_name, u.username, COUNT(o.orderid) as order_count
      FROM orders o
      JOIN users u ON o.dealercode = u.userid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY u.userid, u.full_name, u.username
      ORDER BY order_count DESC
      LIMIT 1
    `, [monthStart, monthEnd]);

    // Most selling manufacturer this month
    const mostSellingManufacturerResult = await db.pool.query(`
      SELECT m.name as manufacturer, COUNT(oi.orderitemsid) as item_count, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [monthStart, monthEnd]);

    // Most selling product this month
    const mostSellingProductResult = await db.pool.query(`
      SELECT p.name, m.name as manufacturer, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY p.id, p.name, m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [monthStart, monthEnd]);

    return {
      totalOrders: parseInt(totalOrdersResult.rows[0]?.count || 0),
      mostOrderedDealer: mostOrderedDealerResult.rows[0] || null,
      mostSellingManufacturer: mostSellingManufacturerResult.rows[0] || null,
      mostSellingProduct: mostSellingProductResult.rows[0] || null
    };
  } catch (error) {
    console.error('Error getting month analytics:', error);
    throw error;
  }
}

// Helper function to get year analytics
async function getYearAnalytics(year = null) {
  try {
    const istComponents = getCurrentISTComponents();
    const targetYear = year || istComponents.year;
    
    const yearStart = new Date(Date.UTC(targetYear, 0, 1));
    const yearEnd = new Date(Date.UTC(targetYear + 1, 0, 1));

    // Total orders this year
    const totalOrdersResult = await db.pool.query(`
      SELECT COUNT(*) as count
      FROM orders 
      WHERE createdat >= $1 AND createdat < $2
    `, [yearStart, yearEnd]);

    // Most ordered dealer this year
    const mostOrderedDealerResult = await db.pool.query(`
      SELECT u.full_name, u.username, COUNT(o.orderid) as order_count
      FROM orders o
      JOIN users u ON o.dealercode = u.userid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY u.userid, u.full_name, u.username
      ORDER BY order_count DESC
      LIMIT 1
    `, [yearStart, yearEnd]);

    // Most selling manufacturer this year
    const mostSellingManufacturerResult = await db.pool.query(`
      SELECT m.name as manufacturer, COUNT(oi.orderitemsid) as item_count, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [yearStart, yearEnd]);

    // Most selling product this year
    const mostSellingProductResult = await db.pool.query(`
      SELECT p.name, m.name as manufacturer, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY p.id, p.name, m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [yearStart, yearEnd]);

    return {
      totalOrders: parseInt(totalOrdersResult.rows[0]?.count || 0),
      mostOrderedDealer: mostOrderedDealerResult.rows[0] || null,
      mostSellingManufacturer: mostSellingManufacturerResult.rows[0] || null,
      mostSellingProduct: mostSellingProductResult.rows[0] || null
    };
  } catch (error) {
    console.error('Error getting year analytics:', error);
    throw error;
  }
}

// Helper function to get specific date analytics
async function getSpecificDateAnalytics(year, month, date) {
  try {
    const dateStart = new Date(Date.UTC(year, month - 1, date));
    const dateEnd = new Date(Date.UTC(year, month - 1, date + 1));

    // Total orders on specific date
    const totalOrdersResult = await db.pool.query(`
      SELECT COUNT(*) as count
      FROM orders 
      WHERE createdat >= $1 AND createdat < $2
    `, [dateStart, dateEnd]);

    // Most ordered dealer on specific date
    const mostOrderedDealerResult = await db.pool.query(`
      SELECT u.full_name, u.username, COUNT(o.orderid) as order_count
      FROM orders o
      JOIN users u ON o.dealercode = u.userid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY u.userid, u.full_name, u.username
      ORDER BY order_count DESC
      LIMIT 1
    `, [dateStart, dateEnd]);

    // Most selling manufacturer on specific date
    const mostSellingManufacturerResult = await db.pool.query(`
      SELECT m.name as manufacturer, COUNT(oi.orderitemsid) as item_count, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [dateStart, dateEnd]);

    // Most selling product on specific date
    const mostSellingProductResult = await db.pool.query(`
      SELECT p.name, m.name as manufacturer, SUM(oi.quantity) as total_quantity
      FROM orderitems oi
      JOIN products p ON oi.productid = p.id
      JOIN product_manufacturers pm ON p.id = pm.product_id
      JOIN manufacturers m ON pm.manufacturer_id = m.id
      JOIN orders o ON oi.orderid = o.orderid
      WHERE o.createdat >= $1 AND o.createdat < $2
      GROUP BY p.id, p.name, m.name
      ORDER BY total_quantity DESC
      LIMIT 1
    `, [dateStart, dateEnd]);

    return {
      totalOrders: parseInt(totalOrdersResult.rows[0]?.count || 0),
      mostOrderedDealer: mostOrderedDealerResult.rows[0] || null,
      mostSellingManufacturer: mostSellingManufacturerResult.rows[0] || null,
      mostSellingProduct: mostSellingProductResult.rows[0] || null
    };
  } catch (error) {
    console.error('Error getting specific date analytics:', error);
    throw error;
  }
}

// Helper function to get month name
function getMonthName(month) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[month - 1] || 'Unknown';
}

module.exports = router;