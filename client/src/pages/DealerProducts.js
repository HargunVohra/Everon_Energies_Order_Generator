import React, { useState, useRef, useCallback } from 'react';
import {
  Box,
  TextField,
  Button,
  Avatar,
  Menu,
  MenuItem,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Typography,
  InputAdornment,
  FormControlLabel,
  Checkbox,
  Paper,
  CircularProgress,
  Select,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Badge,
  IconButton,
  Chip,
} from '@mui/material';
import {
  Search,
  ShoppingCart,
  Add,
  Remove,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import DealerLayout from '../layouts/DealerLayout';
import LogoutConfirmDialog from '../components/LogoutConfirmDialog';
import { useProductFilters } from '../hooks/useProductFilters';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

// Import logo
import logo from '../assets/logo.png';
import { generateAvatarProps } from '../utils/avatarUtils';
import { useCart } from '../contexts/CartContext';
import { apiRequest } from '../config/api';

// Fallback to placeholder images if actual images are not available
let solarImage;
try {
  solarImage = require('../assets/solar.png').default;
} catch {
  solarImage = null;
}

const DealerProducts = () => {
  const { user, logout } = useAuth();
  const { addToCart, isInCart, getItemQuantity, getTotalItems, updateQuantity, removeFromCartSilently } = useCart();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState(null);
  const [viewingProductDiscounts, setViewingProductDiscounts] = useState([]);
  const userInfoRef = React.useRef(null);
  const addToCartTimeoutRef = useRef({});

  const {
    products,
    categories,
    filteredManufacturers,
    selectedCategory,
    selectedManufacturers,
    searchQuery,
    loading,
    handleCategoryChange,
    handleManufacturerChange,
    handleSearchChange
  } = useProductFilters();

  const handleMenuOpen = () => {
    setAnchorEl(userInfoRef.current);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogoutClick = () => {
    handleMenuClose();
    setLogoutDialogOpen(true);
  };

  const handleProfileClick = () => {
    handleMenuClose();
    navigate('/profile');
  };

  const handleLogoutConfirm = () => {
    setLogoutDialogOpen(false);
    logout();
  };

  // Handle view product
  const handleViewProduct = async (product) => {
    setViewingProduct(product);
    
    // Load discounts for this product
    try {
      const data = await apiRequest(`/products/${product.id}/discounts`);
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

  const handleLogoutCancel = () => {
    setLogoutDialogOpen(false);
  };

  const handleAddToCart = useCallback((product) => {
    // Check if product is out of stock
    if (product.quantity === 0) {
      toast.error('This product is currently out of stock');
      return;
    }
    
    // Prevent double clicks using a timeout mechanism
    if (addToCartTimeoutRef.current[product.id]) {
      return; // Already processing this product
    }
    
    addToCartTimeoutRef.current[product.id] = true;
    addToCart(product, 1);
    
    // Clear the timeout after 1 second
    setTimeout(() => {
      delete addToCartTimeoutRef.current[product.id];
    }, 1000);
  }, [addToCart]);

  const handleIncrement = useCallback((product) => {
    const currentQuantity = getItemQuantity(product.id);
    const newQuantity = currentQuantity > 0 ? currentQuantity + 1 : 1;
    
    // Check stock availability
    if (product.quantity !== undefined && newQuantity > product.quantity) {
      toast.error(`Only ${product.quantity} units available for ${product.name}`);
      return;
    }
    
    if (currentQuantity > 0) {
      updateQuantity(product.id, currentQuantity + 1);
    } else {
      addToCart(product, 1);
    }
  }, [getItemQuantity, updateQuantity, addToCart]);

  const handleDecrement = useCallback((product) => {
    const currentQuantity = getItemQuantity(product.id);
    if (currentQuantity > 1) {
      updateQuantity(product.id, currentQuantity - 1);
    } else if (currentQuantity === 1) {
      removeFromCartSilently(product.id);
    }
  }, [getItemQuantity, updateQuantity, removeFromCartSilently]);

  const handleCartClick = () => {
    navigate('/cart');
  };

  const DealerHeader = () => (
    <Box
      sx={{
        backgroundColor: 'white',
        padding: { xs: '15px 20px', sm: '20px 40px' },
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        borderRadius: '8px',
        mb: 3,
      }}
    >
      {/* Mobile Layout */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {/* Logo - Full Width */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
          <img
            src={logo}
            alt="EverOn Energies"
            style={{ height: '40px' }}
          />
        </Box>
        
        {/* Search Bar - Full Width */}
        <Box sx={{ mb: 2 }}>
          <TextField
            placeholder="Search products here....."
            variant="outlined"
            size="small"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            fullWidth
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
              '& .MuiOutlinedInput-root': {
                borderRadius: '25px',
              },
            }}
          />
        </Box>
        
        {/* User Info and Cart */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Badge 
              badgeContent={getTotalItems()} 
              color="error"
              sx={{
                '& .MuiBadge-badge': {
                  backgroundColor: '#E85D2E',
                  color: 'white',
                },
              }}
            >
              <ShoppingCart 
                sx={{ cursor: 'pointer', color: '#666' }} 
                onClick={handleCartClick}
              />
            </Badge>
            <Box 
              ref={userInfoRef}
              sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
            >
              <Avatar
                {...generateAvatarProps(user?.fullName, user?.username)}
                sx={{
                  ...generateAvatarProps(user?.fullName, user?.username).sx,
                  cursor: 'pointer',
                  width: 32,
                  height: 32,
                }}
                onClick={handleMenuOpen}
              />
              <Typography
                variant="body2"
                sx={{ cursor: 'pointer', fontSize: '0.875rem' }}
                onClick={handleMenuOpen}
              >
                {user?.fullName || user?.username || 'Dealer'}
              </Typography>
            </Box>
          </Box>
          <Button
            variant="contained"
            onClick={handleLogoutClick}
            size="small"
            sx={{
              backgroundColor: '#E85D2E',
              color: 'white',
              fontSize: '0.75rem',
              '&:hover': {
                backgroundColor: '#D64A1A',
              },
            }}
          >
            Logout
          </Button>
        </Box>
      </Box>

      {/* Desktop Layout */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <img
            src={logo}
            alt="EverOn Energies"
            style={{ height: '40px' }}
          />
          <TextField
            placeholder="Search products here....."
            variant="outlined"
            size="small"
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
              ml: 4,
              maxWidth: '400px',
              '& .MuiOutlinedInput-root': {
                borderRadius: '25px',
              },
            }}
          />
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <Badge 
            badgeContent={getTotalItems()} 
            color="error"
            sx={{
              '& .MuiBadge-badge': {
                backgroundColor: '#E85D2E',
                color: 'white',
              },
            }}
          >
            <ShoppingCart 
              sx={{ cursor: 'pointer', color: '#666' }} 
              onClick={handleCartClick}
            />
          </Badge>
          <Box 
            ref={userInfoRef}
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <Avatar
              {...generateAvatarProps(user?.fullName, user?.username)}
              sx={{
                ...generateAvatarProps(user?.fullName, user?.username).sx,
                cursor: 'pointer',
                width: 40,
                height: 40,
              }}
              onClick={handleMenuOpen}
            />
            <Typography
              variant="body2"
              sx={{ cursor: 'pointer' }}
              onClick={handleMenuOpen}
            >
              {user?.fullName || user?.username || 'Dealer'}
            </Typography>
          </Box>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'right',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            slotProps={{
              paper: {
                sx: {
                  minWidth: 150,
                  maxWidth: 200,
                  marginTop: '8px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  zIndex: 9999,
                }
              }
            }}
          >
            <MenuItem onClick={handleProfileClick}>View Profile</MenuItem>
          </Menu>
          <Button
            variant="contained"
            onClick={handleLogoutClick}
            sx={{
              backgroundColor: '#E85D2E',
              color: 'white',
              '&:hover': {
                backgroundColor: '#D64A1A',
              },
            }}
          >
            Logout
          </Button>
        </Box>
      </Box>
    </Box>
  );

  return (
    <DealerLayout>
      {/* <DealerHeader /> */}
      
      <Box sx={{ display: 'flex', gap: { xs: 2, md: 4 }, flexDirection: { xs: 'column', md: 'row' } }}>
        {/* Sidebar Filter */}
        <Box sx={{ 
          width: { xs: '100%', md: '220px', xl: '280px' }, 
          flexShrink: 0,
          order: { xs: 1, md: 1 }
        }}>
          <Paper sx={{ padding: { xs: '15px', sm: '20px' }, borderRadius: '8px' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
              Filter Menu
            </Typography>

            {/* Category Filter */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'bold' }}>
                Product Category
              </Typography>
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
                      {category.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            {/* Manufacturer Filter */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'bold' }}>
                Manufacturer
              </Typography>
              {filteredManufacturers.map((manufacturer) => (
                <FormControlLabel
                  key={manufacturer.id}
                  control={
                    <Checkbox
                      checked={selectedManufacturers[manufacturer.name] || false}
                      onChange={() => handleManufacturerChange(manufacturer.name)}
                    />
                  }
                  label={manufacturer.name}
                  sx={{ display: 'block', mb: 0.5 }}
                />
              ))}
            </Box>
          </Paper>
        </Box>

        {/* Products Grid */}
        <Box sx={{ 
          flex: 1,
          order: { xs: 2, md: 2 }
        }}>
          <Typography variant="h5" sx={{ 
            mb: 4, 
            fontWeight: 'bold', 
            textAlign: 'center',
            fontSize: { xs: '1.25rem', sm: '1.5rem' }
          }}>
            OUR PRODUCTS
          </Typography>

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
                      '&:hover': {
                        transform: 'translateY(-4px)',
                      },
                      height: 400,
                      width: 280,
                      display: 'flex',
                      flexDirection: 'column',
                      opacity: product.quantity === 0 ? 0.6 : 1,
                      filter: product.quantity === 0 ? 'grayscale(30%)' : 'none',
                    }}
                  >
                    <CardMedia
                      component="img"
                      height="200"
                      image={product.imageUrl || solarImage || `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3E${encodeURIComponent(product.category)}%3C/text%3E%3C/svg%3E`}
                      alt={product.name}
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3E${encodeURIComponent(product.category)}%3C/text%3E%3C/svg%3E`;
                      }}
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
                        {product.quantity === 0 && (
                          <Chip 
                            label="Out of Stock"
                            size="small"
                            sx={{ 
                              backgroundColor: '#ffebee',
                              color: '#c62828',
                              fontWeight: 'bold'
                            }}
                          />
                        )}
                      </Box>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 1,
                        }}
                      >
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
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 1,
                        }}
                      >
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
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          mb: 2,
                        }}
                      >
                        <Typography variant="body2" color="textSecondary">
                          GST
                        </Typography>
                        <Typography variant="body2" sx={{ 
                          fontWeight: 'bold',
                          color: '#E85D2E'
                        }}>
                          {product.gst || 0}%
                        </Typography>
                      </Box>

                      <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => handleViewProduct(product)}
                          sx={{
                            backgroundColor: '#E85D2E',
                            color: 'white',
                            fontSize: '12px',
                            flex: 1,
                            '&:hover': {
                              backgroundColor: '#D64A1A',
                            },
                          }}
                        >
                          View Details
                        </Button>
                        
                        {/* Quantity Controls */}
                        {isInCart(product.id) ? (
                          <Box sx={{ 
                            display: 'flex', 
                            alignItems: 'center', 
                            gap: 0.5,
                            flex: 1,
                            justifyContent: 'center',
                            border: '1px solid #E85D2E',
                            borderRadius: '4px',
                            padding: '4px'
                          }}>
                            <IconButton
                              size="small"
                              onClick={() => handleDecrement(product)}
                              sx={{ 
                                color: '#E85D2E',
                                padding: '2px',
                                '&:hover': { backgroundColor: '#FFF5F0' }
                              }}
                            >
                              <Remove fontSize="small" />
                            </IconButton>
                            
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                minWidth: '20px', 
                                textAlign: 'center',
                                fontWeight: 'bold',
                                color: '#E85D2E'
                              }}
                            >
                              {getItemQuantity(product.id)}
                            </Typography>
                            
                            <IconButton
                              size="small"
                              onClick={() => handleIncrement(product)}
                              sx={{ 
                                color: '#E85D2E',
                                padding: '2px',
                                '&:hover': { backgroundColor: '#FFF5F0' }
                              }}
                            >
                              <Add fontSize="small" />
                            </IconButton>
                          </Box>
                        ) : product.quantity === 0 ? (
                          <Button
                            size="small"
                            variant="outlined"
                            disabled
                            sx={{
                              color: '#999',
                              borderColor: '#999',
                              fontSize: '12px',
                              flex: 1,
                              cursor: 'not-allowed',
                            }}
                          >
                            Out of Stock
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => handleAddToCart(product)}
                            sx={{
                              color: '#E85D2E',
                              borderColor: '#E85D2E',
                              fontSize: '12px',
                              flex: 1,
                              '&:hover': {
                                backgroundColor: '#E85D2E',
                                color: 'white',
                              },
                            }}
                          >
                            Add to Cart
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      </Box>
      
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
                <Typography variant="subtitle2" color="textSecondary">GST</Typography>
                <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2, color: '#E85D2E' }}>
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
      
      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onClose={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
      />
    </DealerLayout>
  );
};

export default DealerProducts;