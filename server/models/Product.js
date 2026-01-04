const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class Product {
  // Get all products with filtering
  static async findAll(filters = {}, userRole = null) {
    try {
      let query = `
        SELECT 
          p.id,
          p.name,
          p.capacity,
          p.purchase_price,
          p.selling_price,
          p.gst,
          p.description,
          p.image_url,
          p.quantity,
          p.created_at,
          pc.productcategoryname as category_name,
          pc.productcategoryid as category_id,
          STRING_AGG(m.name, ', ') as manufacturer_names,
          ARRAY_AGG(m.id) as manufacturer_ids
        FROM products p
        JOIN productcategories pc ON p.category_id = pc.productcategoryid
        JOIN product_manufacturers pm ON p.id = pm.product_id
        JOIN manufacturers m ON pm.manufacturer_id = m.id
        WHERE 1=1
      `;
      
      // Show only active products for all users (deleted products disappear)
      query += ` AND p.is_active = true`;
      
      const values = [];
      let paramCount = 0;

      // Filter by category
      if (filters.category && filters.category !== 'All Categories') {
        paramCount++;
        query += ` AND pc.productcategoryname = $${paramCount}`;
        values.push(filters.category);
      }

      query += ` GROUP BY p.id, p.name, p.capacity, p.purchase_price, p.selling_price, p.description, p.image_url, p.quantity, p.is_active, p.created_at, pc.productcategoryname, pc.productcategoryid`;

      // Filter by manufacturers (array of manufacturer names)
      if (filters.manufacturers && filters.manufacturers.length > 0) {
        const manufacturerConditions = filters.manufacturers.map(() => {
          paramCount++;
          return `STRING_AGG(m.name, ', ') ILIKE $${paramCount}`;
        }).join(' OR ');
        query += ` HAVING (${manufacturerConditions})`;
        values.push(...filters.manufacturers.map(name => `%${name}%`));
      }

      // Search filter
      if (filters.search) {
        const searchValue = `%${filters.search}%`;
        paramCount++;
        const param1 = paramCount;
        paramCount++;
        const param2 = paramCount;
        paramCount++;
        const param3 = paramCount;
        
        if (filters.manufacturers && filters.manufacturers.length > 0) {
          query += ` AND (p.name ILIKE $${param1} OR p.description ILIKE $${param2} OR STRING_AGG(m.name, ', ') ILIKE $${param3})`;
        } else {
          query += ` HAVING (p.name ILIKE $${param1} OR p.description ILIKE $${param2} OR STRING_AGG(m.name, ', ') ILIKE $${param3})`;
        }
        values.push(searchValue, searchValue, searchValue);
      }

      // For dealers, sort by stock status (in stock first, then out of stock), then by created date
      // For admins, just sort by created date
      if (userRole && userRole.toLowerCase() !== 'admin') {
        query += ' ORDER BY (p.quantity > 0) DESC, p.created_at DESC';
      } else {
        query += ' ORDER BY p.created_at DESC';
      }

      const result = await pool.query(query, values);
      return result.rows.map(row => this.formatProduct(row, userRole));
    } catch (error) {
      console.error('Error in Product.findAll:', error);
      throw new Error(`Failed to fetch products: ${error.message}`);
    }
  }

  // Get product by ID
  static async findById(id, userRole = null) {
    try {
      let query = `
        SELECT 
          p.id,
          p.name,
          p.capacity,
          p.purchase_price,
          p.selling_price,
          p.gst,
          p.description,
          p.image_url,
          p.quantity,
          p.created_at,
          pc.productcategoryname as category_name,
          pc.productcategoryid as category_id,
          STRING_AGG(m.name, ', ') as manufacturer_names,
          ARRAY_AGG(m.id) as manufacturer_ids
        FROM products p
        JOIN productcategories pc ON p.category_id = pc.productcategoryid
        JOIN product_manufacturers pm ON p.id = pm.product_id
        JOIN manufacturers m ON pm.manufacturer_id = m.id
        WHERE p.id = $1
      `;
      
      // For non-admin users, only show active products
      if (userRole && userRole.toLowerCase() !== 'admin') {
        query += ` AND p.is_active = true`;
      }
      
      query += ` GROUP BY p.id, p.name, p.capacity, p.purchase_price, p.selling_price, p.description, p.image_url, p.quantity, p.created_at, pc.productcategoryname, pc.productcategoryid`;
      
      const result = await pool.query(query, [id]);
      return result.rows[0] ? this.formatProduct(result.rows[0], userRole) : null;
    } catch (error) {
      console.error('Error in Product.findById:', error);
      throw new Error(`Failed to fetch product: ${error.message}`);
    }
  }

  // Create new product with multiple manufacturers
  static async create(productData) {
    try {
      const { name, categoryId, manufacturerIds, capacity, purchasePrice, sellingPrice, gst, description, imageUrl, quantity } = productData;
      
      const productId = uuidv4();
      
      // Create the product
      const query = `
        INSERT INTO products (id, name, category_id, capacity, purchase_price, selling_price, gst, description, image_url, quantity)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;
      
      const values = [productId, name, categoryId, capacity, purchasePrice, sellingPrice, gst || 0, description, imageUrl, quantity || 0];
      await pool.query(query, values);
      
      // Add manufacturer associations
      if (manufacturerIds && manufacturerIds.length > 0) {
        for (const manufacturerId of manufacturerIds) {
          await pool.query(
            'INSERT INTO product_manufacturers (product_id, manufacturer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [productId, manufacturerId]
          );
          
          // Ensure category-manufacturer mapping exists
          await this.ensureCategoryManufacturerMapping(categoryId, manufacturerId);
        }
      }
      
      return this.findById(productId, 'admin');
    } catch (error) {
      console.error('Error in Product.create:', error);
      throw new Error(`Failed to create product: ${error.message}`);
    }
  }

  // Update product with multiple manufacturers
  static async update(id, productData) {
    try {
      const { name, categoryId, manufacturerIds, capacity, purchasePrice, sellingPrice, gst, description, imageUrl, quantity } = productData;
      
      const query = `
        UPDATE products 
        SET name = $1, category_id = $2, capacity = $3, 
            purchase_price = $4, selling_price = $5, gst = $6, description = $7, image_url = $8, quantity = $9, updated_at = CURRENT_TIMESTAMP
        WHERE id = $10
        RETURNING *
      `;
      
      const values = [name, categoryId, capacity, purchasePrice, sellingPrice, gst || 0, description, imageUrl, quantity || 0, id];
      const result = await pool.query(query, values);
      
      if (result.rows.length === 0) return null;
      
      // Update manufacturer associations
      if (manufacturerIds && manufacturerIds.length > 0) {
        // Remove existing associations
        await pool.query('DELETE FROM product_manufacturers WHERE product_id = $1', [id]);
        
        // Add new associations
        for (const manufacturerId of manufacturerIds) {
          await pool.query(
            'INSERT INTO product_manufacturers (product_id, manufacturer_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, manufacturerId]
          );
          
          // Ensure category-manufacturer mapping exists
          await this.ensureCategoryManufacturerMapping(categoryId, manufacturerId);
        }
      }
      
      return this.findById(id, 'admin');
    } catch (error) {
      console.error('Error in Product.update:', error);
      throw new Error(`Failed to update product: ${error.message}`);
    }
  }

  // Delete product (soft delete)
  static async delete(id) {
    try {
      const query = 'UPDATE products SET is_active = false WHERE id = $1 RETURNING *';
      const result = await pool.query(query, [id]);
      
      // Return a simple success indicator instead of trying to format incomplete data
      return result.rows[0] ? { id: result.rows[0].id, deleted: true } : null;
    } catch (error) {
      console.error('Error in Product.delete:', error);
      throw new Error(`Failed to delete product: ${error.message}`);
    }
  }

  // Get all categories
  static async getCategories() {
    try {
      const query = 'SELECT productcategoryid as id, productcategoryname as name FROM productcategories ORDER BY productcategoryname';
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('Error in Product.getCategories:', error);
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }
  }

  // Get all manufacturers
  static async getManufacturers() {
    try {
      const query = 'SELECT id, name FROM manufacturers ORDER BY name';
      const result = await pool.query(query);
      return result.rows;
    } catch (error) {
      console.error('💥 Error in Product.getManufacturers:', error);
      throw new Error(`Failed to fetch manufacturers: ${error.message}`);
    }
  }

  // Get manufacturers for a specific category (based on actual products)
  static async getManufacturersByCategory(categoryId) {
    try {
      const query = `
        SELECT DISTINCT m.id, m.name 
        FROM manufacturers m
        JOIN product_manufacturers pm ON m.id = pm.manufacturer_id
        JOIN products p ON pm.product_id = p.id
        JOIN productcategories pc ON p.category_id = pc.productcategoryid
        WHERE pc.productcategoryid = $1 AND p.is_active = true
        ORDER BY m.name
      `;
      const result = await pool.query(query, [categoryId]);
      return result.rows;
    } catch (error) {
      console.error('Error in Product.getManufacturersByCategory:', error);
      throw new Error(`Failed to fetch category manufacturers: ${error.message}`);
    }
  }

  // Create category
  static async createCategory(name) {
    try {
      const existingResult = await pool.query('SELECT productcategoryid FROM productcategories WHERE LOWER(productcategoryname) = LOWER($1)', [name]);
      if (existingResult.rows.length > 0) {
        throw new Error(`Category "${name}" already exists`);
      }
      
      const categoryId = uuidv4();
      await pool.query('INSERT INTO productcategories (productcategoryid, productcategoryname) VALUES ($1, $2)', [categoryId, name]);
      return { id: categoryId, name };
    } catch (error) {
      console.error('Error in Product.createCategory:', error);
      throw error; // Re-throw to preserve the specific error message
    }
  }

  // Create manufacturer
  static async createManufacturer(name) {
    try {
      const existingResult = await pool.query('SELECT id FROM manufacturers WHERE LOWER(name) = LOWER($1)', [name]);
      if (existingResult.rows.length > 0) {
        throw new Error(`Manufacturer "${name}" already exists`);
      }
      
      const manufacturerId = uuidv4();
      await pool.query('INSERT INTO manufacturers (id, name) VALUES ($1, $2)', [manufacturerId, name]);
      return { id: manufacturerId, name };
    } catch (error) {
      console.error('Error in Product.createManufacturer:', error);
      throw error; // Re-throw to preserve the specific error message
    }
  }

  // Update category
  static async updateCategory(id, name) {
    try {
      const existingResult = await pool.query('SELECT productcategoryid FROM productcategories WHERE LOWER(productcategoryname) = LOWER($1) AND productcategoryid != $2', [name, id]);
      if (existingResult.rows.length > 0) {
        throw new Error(`Category "${name}" already exists`);
      }
      
      await pool.query('UPDATE productcategories SET productcategoryname = $1 WHERE productcategoryid = $2', [name, id]);
      return { id, name };
    } catch (error) {
      console.error('Error in Product.updateCategory:', error);
      throw error; // Re-throw to preserve the specific error message
    }
  }

  // Update manufacturer
  static async updateManufacturer(id, name) {
    try {
      const existingResult = await pool.query('SELECT id FROM manufacturers WHERE LOWER(name) = LOWER($1) AND id != $2', [name, id]);
      if (existingResult.rows.length > 0) {
        throw new Error(`Manufacturer "${name}" already exists`);
      }
      
      await pool.query('UPDATE manufacturers SET name = $1 WHERE id = $2', [name, id]);
      return { id, name };
    } catch (error) {
      console.error('Error in Product.updateManufacturer:', error);
      throw error; // Re-throw to preserve the specific error message
    }
  }

  // Delete category
  static async deleteCategory(id) {
    try {
      await pool.query('DELETE FROM productcategories WHERE productcategoryid = $1', [id]);
    } catch (error) {
      console.error('Error in Product.deleteCategory:', error);
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }

  // Delete manufacturer
  static async deleteManufacturer(id) {
    try {
      await pool.query('DELETE FROM manufacturers WHERE id = $1', [id]);
    } catch (error) {
      console.error('Error in Product.deleteManufacturer:', error);
      throw new Error(`Failed to delete manufacturer: ${error.message}`);
    }
  }

  // Helper: Ensure category-manufacturer mapping exists
  static async ensureCategoryManufacturerMapping(categoryId, manufacturerId) {
    try {
      const existingMapping = await pool.query(
        'SELECT id FROM category_manufacturers WHERE category_id = $1 AND manufacturer_id = $2',
        [categoryId, manufacturerId]
      );
      
      if (existingMapping.rows.length === 0) {
        const mappingId = uuidv4();
        await pool.query(
          'INSERT INTO category_manufacturers (id, category_id, manufacturer_id) VALUES ($1, $2, $3)',
          [mappingId, categoryId, manufacturerId]
        );
      }
    } catch (error) {
      console.error('Error in Product.ensureCategoryManufacturerMapping:', error);
      // Don't throw here as this is a helper function
    }
  }

  // Get discounts for a product
  static async getDiscounts(productId) {
    try {
      const query = `
        SELECT discountid as id, minimumquantity as quantity, discountpercentage as percentage
        FROM discounts
        WHERE productid = $1
        ORDER BY minimumquantity ASC
      `;
      const result = await pool.query(query, [productId]);
      return result.rows;
    } catch (error) {
      console.error('Error in Product.getDiscounts:', error);
      throw new Error(`Failed to fetch discounts: ${error.message}`);
    }
  }

  // Save discounts for a product (replaces all existing discounts)
  static async saveDiscounts(productId, discounts) {
    try {
      // Delete existing discounts
      await pool.query('DELETE FROM discounts WHERE productid = $1', [productId]);
      
      // Insert new discounts
      if (discounts && discounts.length > 0) {
        for (const discount of discounts) {
          await pool.query(
            'INSERT INTO discounts (productid, minimumquantity, discountpercentage) VALUES ($1, $2, $3)',
            [productId, discount.quantity, discount.percentage]
          );
        }
      }
      
      return this.getDiscounts(productId);
    } catch (error) {
      console.error('Error in Product.saveDiscounts:', error);
      throw new Error(`Failed to save discounts: ${error.message}`);
    }
  }

  // Format product for API response
  static formatProduct(dbRow, userRole = null) {
    const baseProduct = {
      id: dbRow.id,
      name: dbRow.name,
      category: dbRow.category_name,
      categoryId: dbRow.category_id,
      manufacturers: dbRow.manufacturer_names, // Now a comma-separated string
      manufacturerIds: dbRow.manufacturer_ids, // Array of IDs
      capacity: dbRow.capacity,
      sellingPrice: parseFloat(dbRow.selling_price),
      formattedSellingPrice: `Rs ${parseFloat(dbRow.selling_price).toLocaleString()}`,
      gst: parseFloat(dbRow.gst || 0),
      // Keep price field for backward compatibility (dealers see selling price as "price")
      price: `Rs ${parseFloat(dbRow.selling_price).toLocaleString()}`,
      quantity: dbRow.quantity || 0,
      description: dbRow.description || '',
      imageUrl: dbRow.image_url,
      isActive: dbRow.is_active,
      stockStatus: dbRow.is_active ? 'In Stock' : 'Sold Out',
      createdAt: dbRow.created_at
    };

    // Only include purchase price for admin users
    if (userRole && userRole.toLowerCase() === 'admin') {
      baseProduct.purchasePrice = parseFloat(dbRow.purchase_price);
      baseProduct.formattedPurchasePrice = `Rs ${parseFloat(dbRow.purchase_price).toLocaleString()}`;
    }

    return baseProduct;
  }
}

module.exports = Product;