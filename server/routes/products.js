const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { verifyToken, requireAuth, requireRole } = require('../middleware/auth');

router.use(verifyToken);

// GET /api/products - Get all products with filtering
router.get('/', requireAuth, async (req, res) => {
  try {
    const { category, manufacturers, search } = req.query;
    
    const filters = {};
    if (category) filters.category = category;
    if (search) filters.search = search;
    
    // Handle manufacturers filter (can be multiple)
    if (manufacturers) {
      if (Array.isArray(manufacturers)) {
        filters.manufacturers = manufacturers;
      } else {
        filters.manufacturers = [manufacturers];
      }
    }

    const products = await Product.findAll(filters, req.user.role);
    
    res.json({
      success: true,
      message: 'Products retrieved successfully',
      data: { products }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    
    // Send a proper error response instead of letting the server crash
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// GET /api/products/filters/categories - Get all categories
router.get('/filters/categories', requireAuth, async (req, res) => {
  try {
    const categories = await Product.getCategories();
    
    res.json({
      success: true,
      message: 'Categories retrieved successfully',
      data: { categories }
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories'
    });
  }
});

// GET /api/products/filters/manufacturers - Get all manufacturers
router.get('/filters/manufacturers', requireAuth, async (req, res) => {
  try {
    const manufacturers = await Product.getManufacturers();
    
    res.json({
      success: true,
      message: 'Manufacturers retrieved successfully',
      data: { manufacturers }
    });
  } catch (error) {
    console.error('Error fetching manufacturers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch manufacturers'
    });
  }
});

// GET /api/products/filters/manufacturers/:categoryId - Get manufacturers by category
router.get('/filters/manufacturers/:categoryId', requireAuth, async (req, res) => {
  try {
    const manufacturers = await Product.getManufacturersByCategory(req.params.categoryId);
    
    res.json({
      success: true,
      message: 'Category manufacturers retrieved successfully',
      data: { manufacturers }
    });
  } catch (error) {
    console.error('Error fetching category manufacturers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category manufacturers'
    });
  }
});

// POST /api/products/categories - Create category (admin only)
router.post('/categories', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    const category = await Product.createCategory(name);
    
    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }
    
    console.error('Error creating category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create category'
    });
  }
});

// POST /api/products/manufacturers - Create manufacturer (admin only)
router.post('/manufacturers', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Manufacturer name is required'
      });
    }

    const manufacturer = await Product.createManufacturer(name);
    
    res.status(201).json({
      success: true,
      message: 'Manufacturer created successfully',
      data: manufacturer
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }
    
    console.error('Error creating manufacturer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create manufacturer'
    });
  }
});

// PUT /api/products/categories/:id - Update category (admin only)
router.put('/categories/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required'
      });
    }

    const category = await Product.updateCategory(req.params.id, name);
    
    res.json({
      success: true,
      message: 'Category updated successfully',
      data: category
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }
    
    console.error('Error updating category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update category'
    });
  }
});

// PUT /api/products/manufacturers/:id - Update manufacturer (admin only)
router.put('/manufacturers/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Manufacturer name is required'
      });
    }

    const manufacturer = await Product.updateManufacturer(req.params.id, name);
    
    res.json({
      success: true,
      message: 'Manufacturer updated successfully',
      data: manufacturer
    });
  } catch (error) {
    if (error.message.includes('already exists')) {
      return res.status(409).json({
        success: false,
        message: error.message
      });
    }
    
    console.error('Error updating manufacturer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update manufacturer'
    });
  }
});

// DELETE /api/products/categories/:id - Delete category (admin only)
router.delete('/categories/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    await Product.deleteCategory(req.params.id);
    
    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete category'
    });
  }
});

// DELETE /api/products/manufacturers/:id - Delete manufacturer (admin only)
router.delete('/manufacturers/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    await Product.deleteManufacturer(req.params.id);
    
    res.json({
      success: true,
      message: 'Manufacturer deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting manufacturer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete manufacturer'
    });
  }
});

// GET /api/products/:id/discounts - Get discounts for a product
router.get('/:id/discounts', requireAuth, async (req, res) => {
  try {
    const discounts = await Product.getDiscounts(req.params.id);
    
    res.json({
      success: true,
      message: 'Discounts retrieved successfully',
      data: { discounts }
    });
  } catch (error) {
    console.error('Error fetching discounts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch discounts'
    });
  }
});

// POST /api/products/:id/discounts - Save discounts for a product (admin only)
router.post('/:id/discounts', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { discounts } = req.body;

    if (!Array.isArray(discounts)) {
      return res.status(400).json({
        success: false,
        message: 'Discounts must be an array'
      });
    }

    const savedDiscounts = await Product.saveDiscounts(req.params.id, discounts);
    
    res.json({
      success: true,
      message: 'Discounts saved successfully',
      data: { discounts: savedDiscounts }
    });
  } catch (error) {
    console.error('Error saving discounts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save discounts'
    });
  }
});

// GET /api/products/:id - Get product by ID
router.get('/:id', requireAuth, async (req, res) => {
  try {
    // Pass user role to control what data is returned
    const product = await Product.findById(req.params.id, req.user.role);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product retrieved successfully',
      data: { product }
    });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch product'
    });
  }
});

// POST /api/products - Create product (admin only)
router.post('/', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name, categoryId, manufacturerIds, capacity, purchasePrice, sellingPrice, gst, description, imageUrl, quantity } = req.body;

    if (!name || !categoryId || !manufacturerIds || !Array.isArray(manufacturerIds) || manufacturerIds.length === 0 || !capacity || !purchasePrice || !sellingPrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, categoryId, manufacturerIds (array), capacity, purchasePrice, sellingPrice'
      });
    }

    // Validate that prices are positive numbers
    const parsedPurchasePrice = parseFloat(purchasePrice);
    const parsedSellingPrice = parseFloat(sellingPrice);
    const parsedGst = parseFloat(gst || 0);
    
    if (isNaN(parsedPurchasePrice) || parsedPurchasePrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Purchase price must be a positive number'
      });
    }
    
    if (isNaN(parsedSellingPrice) || parsedSellingPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a positive number'
      });
    }

    // Validate GST percentage
    if (isNaN(parsedGst) || parsedGst < 0 || parsedGst > 100) {
      return res.status(400).json({
        success: false,
        message: 'GST must be a number between 0 and 100'
      });
    }

    // Validate that selling price is greater than or equal to purchase price
    if (parsedSellingPrice < parsedPurchasePrice) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be greater than or equal to purchase price'
      });
    }

    const product = await Product.create({
      name,
      categoryId,
      manufacturerIds,
      capacity,
      purchasePrice: parsedPurchasePrice,
      sellingPrice: parsedSellingPrice,
      gst: parsedGst,
      description,
      imageUrl,
      quantity: parseInt(quantity) || 0
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { product }
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create product'
    });
  }
});

// PUT /api/products/:id - Update product (admin only)
router.put('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const { name, categoryId, manufacturerIds, capacity, purchasePrice, sellingPrice, gst, description, imageUrl, quantity } = req.body;

    if (!name || !categoryId || !manufacturerIds || !Array.isArray(manufacturerIds) || manufacturerIds.length === 0 || !capacity || !purchasePrice || !sellingPrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, categoryId, manufacturerIds (array), capacity, purchasePrice, sellingPrice'
      });
    }

    // Validate that prices are positive numbers
    const parsedPurchasePrice = parseFloat(purchasePrice);
    const parsedSellingPrice = parseFloat(sellingPrice);
    const parsedGst = parseFloat(gst || 0);
    
    if (isNaN(parsedPurchasePrice) || parsedPurchasePrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Purchase price must be a positive number'
      });
    }
    
    if (isNaN(parsedSellingPrice) || parsedSellingPrice <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be a positive number'
      });
    }

    // Validate GST percentage
    if (isNaN(parsedGst) || parsedGst < 0 || parsedGst > 100) {
      return res.status(400).json({
        success: false,
        message: 'GST must be a number between 0 and 100'
      });
    }

    // Validate that selling price is greater than or equal to purchase price
    if (parsedSellingPrice < parsedPurchasePrice) {
      return res.status(400).json({
        success: false,
        message: 'Selling price must be greater than or equal to purchase price'
      });
    }

    const product = await Product.update(req.params.id, {
      name,
      categoryId,
      manufacturerIds,
      capacity,
      purchasePrice: parsedPurchasePrice,
      sellingPrice: parsedSellingPrice,
      gst: parsedGst,
      description,
      imageUrl,
      quantity: parseInt(quantity) || 0
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product updated successfully',
      data: { product }
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update product'
    });
  }
});

// DELETE /api/products/:id - Delete product (admin only)
router.delete('/:id', requireAuth, requireRole(['admin']), async (req, res) => {
  try {
    const product = await Product.delete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    res.json({
      success: true,
      message: 'Product deleted successfully',
      data: { product }
    });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product'
    });
  }
});

module.exports = router;