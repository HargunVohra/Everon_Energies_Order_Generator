import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
} from '@mui/material';
import {
  Search,
  Add,
  Edit,
  Delete,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import DashboardLayout from '../layouts/DashboardLayout';
import { useProductFilters } from '../hooks/useProductFilters';
import config from '../config/env';

const API_BASE_URL = config.API_BASE_URL;

const AdminProducts = () => {
  const {
    products,
    categories,
    allManufacturers,
    filteredManufacturers,
    selectedCategory,
    selectedManufacturers,
    searchQuery,
    loading,
    handleCategoryChange,
    handleManufacturerChange,
    handleSearchChange,
    refreshData
  } = useProductFilters();

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [createCategoryDialogOpen, setCreateCategoryDialogOpen] = useState(false);
  const [createManufacturerDialogOpen, setCreateManufacturerDialogOpen] = useState(false);
  const [editCategoryDialogOpen, setEditCategoryDialogOpen] = useState(false);
  const [editManufacturerDialogOpen, setEditManufacturerDialogOpen] = useState(false);
  const [deleteCategoryDialogOpen, setDeleteCategoryDialogOpen] = useState(false);
  const [deleteManufacturerDialogOpen, setDeleteManufacturerDialogOpen] = useState(false);
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  
  // Form states
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [productToDelete, setProductToDelete] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newManufacturerName, setNewManufacturerName] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);
  const [editingManufacturer, setEditingManufacturer] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [manufacturerToDelete, setManufacturerToDelete] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    categoryId: '',
    manufacturerIds: [],
    capacity: '',
    purchasePrice: '',
    sellingPrice: '',
    gst: '',
    quantity: '',
    description: '',
    imageUrl: ''
  });
  
  // Available manufacturers for the selected category in the form
  const [availableManufacturers, setAvailableManufacturers] = useState([]);
  
  // Image upload state
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Discount management state
  const [discounts, setDiscounts] = useState([]);
  const [newDiscount, setNewDiscount] = useState({ quantity: '', percentage: '' });
  const [viewingProductDiscounts, setViewingProductDiscounts] = useState([]);

  // Handle image upload
  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target.result);
        // For now, just use the preview URL as imageUrl (in production, you'd upload to server)
        handleProductFormChange('imageUrl', e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Clear image
  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    handleProductFormChange('imageUrl', '');
  };

  // Handle manage discounts
  const handleManageDiscounts = async () => {
    // Load existing discounts if editing a product
    if (editingProduct) {
      try {
        const response = await fetch(`${API_BASE_URL}/products/${editingProduct.id}/discounts`, {
          credentials: 'include',
        });
        const data = await response.json();
        if (data.success) {
          setDiscounts(data.data.discounts);
        }
      } catch (error) {
        console.error('Error loading discounts:', error);
      }
    }
    setDiscountDialogOpen(true);
  };

  // Save discounts to database
  const saveDiscounts = async () => {
    if (!editingProduct) {
      toast.error('Please save the product first before managing discounts');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/products/${editingProduct.id}/discounts`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discounts }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Discounts saved successfully');
        setDiscountDialogOpen(false);
      } else {
        toast.error(data.message || 'Failed to save discounts');
      }
    } catch (error) {
      toast.error('Error saving discounts');
    }
  };

  // Add discount tier
  const addDiscountTier = () => {
    if (newDiscount.quantity && newDiscount.percentage) {
      setDiscounts([...discounts, { 
        quantity: parseInt(newDiscount.quantity), 
        percentage: parseFloat(newDiscount.percentage) 
      }]);
      setNewDiscount({ quantity: '', percentage: '' });
    }
  };

  // Remove discount tier
  const removeDiscountTier = (index) => {
    setDiscounts(discounts.filter((_, i) => i !== index));
  };
  const fetchAllManufacturersForForm = async () => {
    try {
      // console.log('🔍 Fetching ALL manufacturers for form...');
      const response = await fetch(`${API_BASE_URL}/products/filters/manufacturers`, {
        credentials: 'include',
      });
      const data = await response.json();
      // console.log('📦 Manufacturers response:', data);
      if (data.success) {
        // console.log('✅ Setting availableManufacturers:', data.data.manufacturers);
        setAvailableManufacturers(data.data.manufacturers);
      } else {
        console.error('❌ Failed to fetch manufacturers:', data.message);
        setAvailableManufacturers([]);
      }
    } catch (error) {
      console.error('💥 Error fetching all manufacturers:', error);
      setAvailableManufacturers([]);
    }
  };

  // Handle product form changes
  const handleProductFormChange = (field, value) => {
    setProductForm(prev => ({ ...prev, [field]: value }));
    
    // When category changes, we still show ALL manufacturers (not just category-associated ones)
    if (field === 'categoryId') {
      // Don't filter manufacturers - keep showing all manufacturers
      setProductForm(prev => ({ ...prev, manufacturerIds: [] }));
    }
  };
  
  // Handle manufacturer checkbox toggle
  const handleManufacturerToggle = (manufacturerId) => {
    setProductForm(prev => {
      const currentIds = prev.manufacturerIds || [];
      const isSelected = currentIds.includes(manufacturerId);
      
      return {
        ...prev,
        manufacturerIds: isSelected
          ? currentIds.filter(id => id !== manufacturerId)
          : [...currentIds, manufacturerId]
      };
    });
  };

  // Handle create product
  const handleCreateProduct = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Product created successfully');
        setCreateDialogOpen(false);
        
        // Clear all form states
        setProductForm({
          name: '',
          categoryId: '',
          manufacturerIds: [],
          capacity: '',
          purchasePrice: '',
          sellingPrice: '',
          gst: '',
          quantity: '',
          description: '',
          imageUrl: ''
        });
        setAvailableManufacturers([]);
        setDiscounts([]);
        setNewDiscount({ quantity: '', percentage: '' });
        clearImage(); // Clear image state
        
        refreshData();
      } else {
        toast.error(data.message || 'Failed to create product');
      }
    } catch (error) {
      toast.error('Error creating product');
    }
  };

  // Handle view product
  const handleViewProduct = async (product) => {
    setViewingProduct(product);
    
    // Load discounts for this product
    try {
      const response = await fetch(`${API_BASE_URL}/products/${product.id}/discounts`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        setViewingProductDiscounts(data.data.discounts);
      } else {
        setViewingProductDiscounts([]);
      }
    } catch (error) {
      console.error('Error loading product discounts:', error);
      setViewingProductDiscounts([]);
    }
    
    setViewDialogOpen(true);
  };

  // Handle edit product
  const handleEditProduct = async (product) => {
    // console.log('🔧 Opening edit dialog for product:', product.name);
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      categoryId: product.categoryId,
      manufacturerIds: product.manufacturerIds || [],
      capacity: product.capacity,
      purchasePrice: product.purchasePrice || '',
      sellingPrice: product.sellingPrice || '',
      gst: product.gst || '',
      quantity: product.quantity || 0,
      description: product.description,
      imageUrl: product.imageUrl || ''
    });
    
    // console.log('📋 Product form set with manufacturerIds:', product.manufacturerIds);
    
    // Load all manufacturers for the edit form
    // console.log('🔄 Loading all manufacturers for edit form...');
    await fetchAllManufacturersForForm();
    
    // Set image preview if product has an image
    if (product.imageUrl) {
      setImagePreview(product.imageUrl);
    } else {
      clearImage();
    }
    
    setEditDialogOpen(true);
    // console.log('✅ Edit dialog opened');
  };

  // Handle update product
  const handleUpdateProduct = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/${editingProduct.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Product updated successfully');
        setEditDialogOpen(false);
        setEditingProduct(null);
        setAvailableManufacturers([]);
        
        // Update the filter menu manufacturers for current category immediately
        if (selectedCategory && selectedCategory !== 'All Categories') {
          const category = categories.find(cat => cat.name === selectedCategory);
          if (category) {
            // Fetch updated manufacturers for the current category
            try {
              const response = await fetch(`${API_BASE_URL}/products/filters/manufacturers/${category.id}`, {
                credentials: 'include',
              });
              const data = await response.json();
              if (data.success) {
                // Update filteredManufacturers directly
                const updatedManufacturers = data.data.manufacturers;
                
                // Update the selected manufacturers state to include new ones and remove old ones
                const newSelectedManufacturers = {};
                updatedManufacturers.forEach(manufacturer => {
                  newSelectedManufacturers[manufacturer.name] = selectedManufacturers[manufacturer.name] || true;
                });
                
                // Update both filtered manufacturers and selected state
                handleCategoryChange(selectedCategory); 
              }
            } catch (error) {
              console.error('Error updating filter manufacturers:', error);
            }
          }
        }
        
        refreshData();
      } else {
        toast.error(data.message || 'Failed to update product');
      }
    } catch (error) {
      toast.error('Error updating product');
    }
  };

  // Handle delete product
  const handleDeleteProduct = (product) => {
    setProductToDelete(product);
    setDeleteDialogOpen(true);
  };

  // Confirm delete product
  const confirmDeleteProduct = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/${productToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Product deleted successfully');
        setDeleteDialogOpen(false);
        setProductToDelete(null);
        refreshData();
      } else {
        toast.error(data.message || 'Failed to delete product');
      }
    } catch (error) {
      toast.error('Error deleting product');
    }
  };

  // Handle create category
  const handleCreateCategory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/categories`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Category created successfully');
        setCreateCategoryDialogOpen(false);
        setNewCategoryName('');
        
        // Refresh data
        await refreshData();
      } else {
        toast.error(data.message || 'Failed to create category');
      }
    } catch (error) {
      toast.error('Error creating category');
    }
  };

  // Handle create manufacturer
  const handleCreateManufacturer = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/manufacturers`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newManufacturerName }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Manufacturer created successfully');
        setCreateManufacturerDialogOpen(false);
        setNewManufacturerName('');
        
        // Simple fix: Just refresh the data, the hook will handle the rest
        refreshData();
      } else {
        toast.error(data.message || 'Failed to create manufacturer');
      }
    } catch (error) {
      toast.error('Error creating manufacturer');
    }
  };

  // Handle edit category
  const handleEditCategory = (category) => {
    setEditingCategory(category);
    setNewCategoryName(category.name);
    setEditCategoryDialogOpen(true);
  };

  // Handle update category
  const handleUpdateCategory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/categories/${editingCategory.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Category updated successfully');
        setEditCategoryDialogOpen(false);
        setEditingCategory(null);
        setNewCategoryName('');
        
        // Refresh data
        await refreshData();
      } else {
        toast.error(data.message || 'Failed to update category');
      }
    } catch (error) {
      toast.error('Error updating category');
    }
  };

  // Handle delete category
  const handleDeleteCategory = (category) => {
    setCategoryToDelete(category);
    setDeleteCategoryDialogOpen(true);
  };

  // Confirm delete category
  const confirmDeleteCategory = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/categories/${categoryToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Category deleted successfully');
        setDeleteCategoryDialogOpen(false);
        setCategoryToDelete(null);
        
        // If we're deleting the currently selected category, reset to "All Categories"
        if (selectedCategory === categoryToDelete.name) {
          handleCategoryChange('All Categories');
        }
        
        // Refresh data
        await refreshData();
      } else {
        toast.error(data.message || 'Failed to delete category');
      }
    } catch (error) {
      toast.error('Error deleting category');
    }
  };

  // Handle edit manufacturer
  const handleEditManufacturer = (manufacturer) => {
    setEditingManufacturer(manufacturer);
    setNewManufacturerName(manufacturer.name);
    setEditManufacturerDialogOpen(true);
  };

  // Handle update manufacturer
  const handleUpdateManufacturer = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/manufacturers/${editingManufacturer.id}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newManufacturerName }),
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Manufacturer updated successfully');
        setEditManufacturerDialogOpen(false);
        setEditingManufacturer(null);
        setNewManufacturerName('');
        
        // Simple fix: Just refresh the data
        refreshData();
      } else {
        toast.error(data.message || 'Failed to update manufacturer');
      }
    } catch (error) {
      toast.error('Error updating manufacturer');
    }
  };

  // Handle delete manufacturer
  const handleDeleteManufacturer = (manufacturer) => {
    setManufacturerToDelete(manufacturer);
    setDeleteManufacturerDialogOpen(true);
  };

  // Confirm delete manufacturer
  const confirmDeleteManufacturer = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/manufacturers/${manufacturerToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        toast.success('Manufacturer deleted successfully');
        setDeleteManufacturerDialogOpen(false);
        setManufacturerToDelete(null);
        
        // Simple fix: Just refresh the data
        refreshData();
      } else {
        toast.error(data.message || 'Failed to delete manufacturer');
      }
    } catch (error) {
      toast.error('Error deleting manufacturer');
    }
  };

  return (
    <DashboardLayout>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" sx={{ 
          fontWeight: 'bold', 
          color: '#333',
          fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' }
        }}>
          PRODUCTS MANAGEMENT
        </Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => {
            // console.log('➕ Opening create dialog...');
            setCreateDialogOpen(true);
            // console.log('🔄 Loading all manufacturers for create form...');
            fetchAllManufacturersForForm(); // Load all manufacturers for create form
          }}
          sx={{
            backgroundColor: '#E85D2E',
            color: 'white',
            '&:hover': { backgroundColor: '#D64A1A' },
          }}
        >
          Create Product
        </Button>
      </Box>

      {/* Search Bar */}
      <Box sx={{ 
        mb: 4, 
        display: 'flex', 
        justifyContent: 'center',
        width: '100%'
      }}>
        <TextField
          placeholder="Search products here....."
          variant="outlined"
          size="medium"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            },
          }}
          sx={{
            width: { xs: '100%', lg: '70%' },
            '& .MuiOutlinedInput-root': { borderRadius: '25px' },
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', gap: { xs: 2, md: 4 }, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Sidebar Filter */}
        <Box sx={{ 
          width: { xs: '100%', md: '280px', xl: '320px' }, 
          flexShrink: 0,
          order: { xs: 1, md: 1 }
        }}>
          <Paper sx={{ padding: { xs: '15px', sm: '20px' }, borderRadius: '8px' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              Filter Menu
            </Typography>

            {/* Category Filter */}
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                  Product Category
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => setCreateCategoryDialogOpen(true)}
                  sx={{ color: '#E85D2E' }}
                >
                  <Add fontSize="small" />
                </IconButton>
              </Box>
              <FormControl fullWidth size="small">
                <InputLabel>Select Category</InputLabel>
                <Select
                  value={selectedCategory}
                  label="Select Category"
                  onChange={(e) => handleCategoryChange(e.target.value)}
                >
                  <MenuItem value="All Categories">All Categories</MenuItem>
                  {categories.map((category) => (
                    <MenuItem key={category.id} value={category.name}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                        <span>{category.name}</span>
                        <Box sx={{ display: 'flex', gap: 0.5 }}>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditCategory(category);
                            }}
                            sx={{ color: '#E85D2E', p: 0.5 }}
                          >
                            <Edit fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCategory(category);
                            }}
                            sx={{ color: '#f44336', p: 0.5 }}
                          >
                            <Delete fontSize="small" />
                          </IconButton>
                        </Box>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Manufacturer Filter */}
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                  Manufacturer
                </Typography>
                <IconButton
                  size="small"
                  onClick={() => setCreateManufacturerDialogOpen(true)}
                  sx={{ color: '#E85D2E' }}
                >
                  <Add fontSize="small" />
                </IconButton>
              </Box>
              {filteredManufacturers.map((manufacturer) => (
                <Box key={manufacturer.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 0.5 }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectedManufacturers[manufacturer.name] || false}
                        onChange={() => handleManufacturerChange(manufacturer.name)}
                      />
                    }
                    label={manufacturer.name}
                    sx={{ flex: 1 }}
                  />
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <IconButton
                      size="small"
                      onClick={() => handleEditManufacturer(manufacturer)}
                      sx={{ color: '#E85D2E', p: 0.5 }}
                    >
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDeleteManufacturer(manufacturer)}
                      sx={{ color: '#f44336', p: 0.5 }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              ))}
            </Box>
          </Paper>
        </Box>

        {/* Products Grid */}
        <Box sx={{ 
          flex: 1,
          order: { xs: 2, md: 2 }
        }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ justifyContent: 'center' }}>
              {products.map((product) => (
                <Grid item xs={12} sm={6} md={4} xl={4} key={product.id} sx={{ display: 'flex', justifyContent: 'center' }}>
                  <Card
                    sx={{
                      borderRadius: '8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      transition: 'transform 0.2s',
                      '&:hover': { transform: 'translateY(-4px)' },
                      height: 400,
                      width: 280,
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <CardMedia
                      component="img"
                      height="200"
                      sx={{ objectFit: 'cover', width: '100%' }}
                      image={product.imageUrl || `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3E${encodeURIComponent(product.category)}%3C/text%3E%3C/svg%3E`}
                      alt={product.name}
                    />
                    <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="h6" sx={{ 
                          fontWeight: 'bold',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '150px'
                        }}>
                          {product.name}
                        </Typography>
                        <Chip 
                          label={product.quantity > 0 ? `In Stock (${product.quantity})` : 'Out of Stock'}
                          size="small"
                          sx={{ 
                            backgroundColor: product.quantity > 0 ? '#e8f5e8' : '#ffebee',
                            color: product.quantity > 0 ? '#2e7d32' : '#c62828',
                            fontWeight: 'bold'
                          }}
                        />
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" color="textSecondary">
                          Manufacturer
                        </Typography>
                        <Typography variant="body2" sx={{ 
                          fontWeight: 'bold',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '120px'
                        }}>
                          {product.manufacturers}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" color="textSecondary">
                          Capacity
                        </Typography>
                        <Typography variant="body2" sx={{ 
                          fontWeight: 'bold',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          maxWidth: '100px'
                        }}>
                          {product.capacity}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                        <Typography variant="body2" color="textSecondary">
                          Price
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {product.formattedSellingPrice || product.price}
                        </Typography>
                      </Box>
                      <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleViewProduct(product)}
                          sx={{
                            color: '#E85D2E',
                            borderColor: '#E85D2E',
                            fontSize: '12px',
                            flex: 1,
                            '&:hover': { borderColor: '#D64A1A', backgroundColor: '#FFF5F0' },
                          }}
                        >
                          View
                        </Button>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleEditProduct(product)}
                          sx={{
                            backgroundColor: '#E85D2E',
                            color: 'white',
                            fontSize: '12px',
                            flex: 1,
                            '&:hover': { backgroundColor: '#D64A1A' },
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleDeleteProduct(product)}
                          sx={{
                            color: '#f44336',
                            borderColor: '#f44336',
                            fontSize: '12px',
                            flex: 1,
                            '&:hover': { borderColor: '#d32f2f', backgroundColor: '#ffebee' },
                          }}
                        >
                          Delete
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      </Box>

      {/* Create Product Dialog */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create New Product</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Product Name"
              value={productForm.name}
              onChange={(e) => handleProductFormChange('name', e.target.value)}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={productForm.categoryId}
                label="Category"
                onChange={(e) => handleProductFormChange('categoryId', e.target.value)}
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            {/* Manufacturers Checkboxes */}
            {availableManufacturers.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                  Select Manufacturers
                </Typography>
                {availableManufacturers.map((manufacturer) => (
                  <FormControlLabel
                    key={manufacturer.id}
                    control={
                      <Checkbox
                        checked={productForm.manufacturerIds.includes(manufacturer.id)}
                        onChange={() => handleManufacturerToggle(manufacturer.id)}
                      />
                    }
                    label={manufacturer.name}
                    sx={{ display: 'block', mb: 0.5 }}
                  />
                ))}
              </Box>
            )}
            
            <TextField
              label="Capacity"
              value={productForm.capacity}
              onChange={(e) => handleProductFormChange('capacity', e.target.value)}
              fullWidth
            />
            <TextField
              label="Purchase Price (Rs)"
              type="number"
              value={productForm.purchasePrice}
              onChange={(e) => handleProductFormChange('purchasePrice', e.target.value)}
              fullWidth
              helperText="Price at which you purchase this product from supplier"
              inputProps={{ min: 0.01, step: 0.01 }}
            />
            <TextField
              label="Selling Price (Rs)"
              type="number"
              value={productForm.sellingPrice}
              onChange={(e) => handleProductFormChange('sellingPrice', e.target.value)}
              fullWidth
              helperText="Price at which you sell this product to customers"
              inputProps={{ min: 0.01, step: 0.01 }}
            />
            <TextField
              label="Quantity"
              type="number"
              value={productForm.quantity}
              onChange={(e) => handleProductFormChange('quantity', e.target.value)}
              fullWidth
            />
            <Button
              variant="outlined"
              onClick={handleManageDiscounts}
              sx={{ mb: 2 }}
            >
              Manage Discounts
            </Button>
            <TextField
              label="Description"
              multiline
              rows={3}
              value={productForm.description}
              onChange={(e) => handleProductFormChange('description', e.target.value)}
              fullWidth
            />
            <TextField
              label="GST (%)"
              type="number"
              value={productForm.gst}
              onChange={(e) => handleProductFormChange('gst', e.target.value)}
              fullWidth
              helperText="GST percentage applied to this product (e.g., 18 for 18%)"
              inputProps={{ min: 0, max: 100, step: 0.01 }}
            />
            
            {/* Image Upload Section */}
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                Product Image
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="image-upload-create"
                  type="file"
                  onChange={handleImageUpload}
                />
                <label htmlFor="image-upload-create">
                  <Button variant="outlined" component="span" fullWidth>
                    Choose Image
                  </Button>
                </label>
                
                {imagePreview && (
                  <Box sx={{ position: 'relative', maxWidth: 200, mx: 'auto' }}>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid #ddd'
                      }}
                    />
                    <Button
                      size="small"
                      onClick={clearImage}
                      sx={{
                        position: 'absolute',
                        top: 5,
                        right: 5,
                        minWidth: 'auto',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'white',
                        '&:hover': { backgroundColor: 'rgba(0,0,0,0.9)' }
                      }}
                    >
                      ✕
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateProduct} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Product</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
            <TextField
              label="Product Name"
              value={productForm.name}
              onChange={(e) => handleProductFormChange('name', e.target.value)}
              fullWidth
            />
            <FormControl fullWidth>
              <InputLabel>Category</InputLabel>
              <Select
                value={productForm.categoryId}
                label="Category"
                onChange={(e) => handleProductFormChange('categoryId', e.target.value)}
              >
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            
            {/* Manufacturers Checkboxes */}
            {availableManufacturers.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                  Select Manufacturers
                </Typography>
                {availableManufacturers.map((manufacturer) => (
                  <FormControlLabel
                    key={manufacturer.id}
                    control={
                      <Checkbox
                        checked={productForm.manufacturerIds.includes(manufacturer.id)}
                        onChange={() => handleManufacturerToggle(manufacturer.id)}
                      />
                    }
                    label={manufacturer.name}
                    sx={{ display: 'block', mb: 0.5 }}
                  />
                ))}
              </Box>
            )}
            
            <TextField
              label="Capacity"
              value={productForm.capacity}
              onChange={(e) => handleProductFormChange('capacity', e.target.value)}
              fullWidth
            />
            <TextField
              label="Purchase Price (Rs)"
              type="number"
              value={productForm.purchasePrice}
              onChange={(e) => handleProductFormChange('purchasePrice', e.target.value)}
              fullWidth
              helperText="Price at which you purchase this product from supplier"
              inputProps={{ min: 0.01, step: 0.01 }}
            />
            <TextField
              label="Selling Price (Rs)"
              type="number"
              value={productForm.sellingPrice}
              onChange={(e) => handleProductFormChange('sellingPrice', e.target.value)}
              fullWidth
              helperText="Price at which you sell this product to customers"
              inputProps={{ min: 0.01, step: 0.01 }}
            />
            <TextField
              label="Quantity"
              type="number"
              value={productForm.quantity}
              onChange={(e) => handleProductFormChange('quantity', e.target.value)}
              fullWidth
            />
            <Button
              variant="outlined"
              onClick={handleManageDiscounts}
              sx={{ mb: 2 }}
            >
              Manage Discounts
            </Button>
            <TextField
              label="Description"
              multiline
              rows={3}
              value={productForm.description}
              onChange={(e) => handleProductFormChange('description', e.target.value)}
              fullWidth
            />
            <TextField
              label="GST (%)"
              type="number"
              value={productForm.gst}
              onChange={(e) => handleProductFormChange('gst', e.target.value)}
              fullWidth
              helperText="GST percentage applied to this product (e.g., 18 for 18%)"
              inputProps={{ min: 0, max: 100, step: 0.01 }}
            />
            
            {/* Image Upload Section */}
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 'bold' }}>
                Product Image
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="image-upload-edit"
                  type="file"
                  onChange={handleImageUpload}
                />
                <label htmlFor="image-upload-edit">
                  <Button variant="outlined" component="span" fullWidth>
                    Choose Image
                  </Button>
                </label>
                
                {imagePreview && (
                  <Box sx={{ position: 'relative', maxWidth: 200, mx: 'auto' }}>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      style={{
                        width: '100%',
                        height: 150,
                        objectFit: 'cover',
                        borderRadius: 8,
                        border: '1px solid #ddd'
                      }}
                    />
                    <Button
                      size="small"
                      onClick={clearImage}
                      sx={{
                        position: 'absolute',
                        top: 5,
                        right: 5,
                        minWidth: 'auto',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        color: 'white',
                        '&:hover': { backgroundColor: 'rgba(0,0,0,0.9)' }
                      }}
                    >
                      ✕
                    </Button>
                  </Box>
                )}
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleUpdateProduct} variant="contained">Update</Button>
        </DialogActions>
      </Dialog>

      {/* View Product Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Product Details</DialogTitle>
        <DialogContent>
          {viewingProduct && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
              {/* Product Image */}
              {viewingProduct.imageUrl && (
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                  <img
                    src={viewingProduct.imageUrl}
                    alt={viewingProduct.name}
                    style={{
                      maxWidth: '100%',
                      height: 200,
                      objectFit: 'cover',
                      borderRadius: 8,
                      border: '1px solid #ddd'
                    }}
                  />
                </Box>
              )}
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Product Name</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.name}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Category</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.category}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Manufacturers</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.manufacturers}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Capacity</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.capacity}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Purchase Price</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.formattedPurchasePrice || `Rs ${viewingProduct.purchasePrice?.toLocaleString()}`}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Selling Price</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.formattedSellingPrice || `Rs ${viewingProduct.sellingPrice?.toLocaleString()}`}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">GST</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.gst || 0}%
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Quantity</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {viewingProduct.quantity || 0}
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" color="textSecondary">Discount Tiers</Typography>
                {viewingProductDiscounts.length === 0 ? (
                  <Typography variant="body1" sx={{ mb: 2, color: 'text.secondary' }}>
                    No discount tiers configured
                  </Typography>
                ) : (
                  <Box sx={{ mb: 2 }}>
                    {viewingProductDiscounts.map((discount, index) => (
                      <Typography key={index} variant="body2" sx={{ mb: 0.5 }}>
                        • Buy {discount.quantity}+ units → {discount.percentage}% off
                      </Typography>
                    ))}
                  </Box>
                )}
              </Box>
              
              {viewingProduct.description && (
                <Box>
                  <Typography variant="subtitle2" color="textSecondary">Description</Typography>
                  <Typography variant="body1" sx={{ mb: 2 }}>
                    {viewingProduct.description}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Product</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete "{productToDelete?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmDeleteProduct} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Create Category Dialog */}
      <Dialog open={createCategoryDialogOpen} onClose={() => setCreateCategoryDialogOpen(false)}>
        <DialogTitle>Create New Category</DialogTitle>
        <DialogContent>
          <TextField
            label="Category Name"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateCategoryDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateCategory} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Create Manufacturer Dialog */}
      <Dialog open={createManufacturerDialogOpen} onClose={() => setCreateManufacturerDialogOpen(false)}>
        <DialogTitle>Create New Manufacturer</DialogTitle>
        <DialogContent>
          <TextField
            label="Manufacturer Name"
            value={newManufacturerName}
            onChange={(e) => setNewManufacturerName(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateManufacturerDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateManufacturer} variant="contained">Create</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog open={editCategoryDialogOpen} onClose={() => setEditCategoryDialogOpen(false)}>
        <DialogTitle>Edit Category</DialogTitle>
        <DialogContent>
          <TextField
            label="Category Name"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditCategoryDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleUpdateCategory} variant="contained">Update</Button>
        </DialogActions>
      </Dialog>

      {/* Edit Manufacturer Dialog */}
      <Dialog open={editManufacturerDialogOpen} onClose={() => setEditManufacturerDialogOpen(false)}>
        <DialogTitle>Edit Manufacturer</DialogTitle>
        <DialogContent>
          <TextField
            label="Manufacturer Name"
            value={newManufacturerName}
            onChange={(e) => setNewManufacturerName(e.target.value)}
            fullWidth
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditManufacturerDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleUpdateManufacturer} variant="contained">Update</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Category Dialog */}
      <Dialog open={deleteCategoryDialogOpen} onClose={() => setDeleteCategoryDialogOpen(false)}>
        <DialogTitle>Delete Category</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete category "{categoryToDelete?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteCategoryDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmDeleteCategory} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Manufacturer Dialog */}
      <Dialog open={deleteManufacturerDialogOpen} onClose={() => setDeleteManufacturerDialogOpen(false)}>
        <DialogTitle>Delete Manufacturer</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete manufacturer "{manufacturerToDelete?.name}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteManufacturerDialogOpen(false)}>Cancel</Button>
          <Button onClick={confirmDeleteManufacturer} variant="contained" color="error">Delete</Button>
        </DialogActions>
      </Dialog>

      {/* Discount Management Dialog */}
      <Dialog open={discountDialogOpen} onClose={() => setDiscountDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Manage Quantity Discounts</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>Add Discount Tier</Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
              <TextField
                label="Minimum Quantity"
                type="number"
                value={newDiscount.quantity}
                onChange={(e) => setNewDiscount({...newDiscount, quantity: e.target.value})}
                sx={{ flex: 1 }}
              />
              <TextField
                label="Discount %"
                type="number"
                value={newDiscount.percentage}
                onChange={(e) => setNewDiscount({...newDiscount, percentage: e.target.value})}
                sx={{ flex: 1 }}
              />
              <Button variant="contained" onClick={addDiscountTier}>Add</Button>
            </Box>
            
            <Typography variant="h6" sx={{ mb: 2 }}>Current Discount Tiers</Typography>
            {discounts.length === 0 ? (
              <Typography color="textSecondary">No discount tiers configured</Typography>
            ) : (
              <Box>
                {discounts.map((discount, index) => (
                  <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, border: '1px solid #ddd', borderRadius: 1, mb: 1 }}>
                    <Typography>Buy {discount.quantity}+ items → {discount.percentage}% off</Typography>
                    <Button color="error" onClick={() => removeDiscountTier(index)}>Remove</Button>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDiscountDialogOpen(false)}>Close</Button>
          <Button variant="contained" onClick={saveDiscounts}>Save Discounts</Button>
        </DialogActions>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminProducts;