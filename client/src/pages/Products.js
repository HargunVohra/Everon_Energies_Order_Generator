import React, { useState } from 'react';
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
  FormControl,
  InputLabel,
  Select,
  CircularProgress,
} from '@mui/material';
import {
  Search,
  ShoppingCart,
  LogoutOutlined,
} from '@mui/icons-material';
import ProductsLayout from '../layouts/ProductsLayout';
import { useProductFilters } from '../hooks/useProductFilters';

// Fallback to placeholder images if actual images are not available
let solarImage;
try {
  solarImage = require('../assets/solar.png').default;
} catch {
  solarImage = null;
}

const Products = () => {
  const [anchorEl, setAnchorEl] = useState(null);
  
  // Use the same filtering logic as admin page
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
    handleSearchChange,
  } = useProductFilters();

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const ProductHeader = () => (
    <Box
      sx={{
        backgroundColor: 'white',
        padding: '20px 40px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <TextField
          placeholder="Search products here....."
          variant="outlined"
          size="small"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1,
            maxWidth: '500px',
            '& .MuiOutlinedInput-root': {
              borderRadius: '25px',
            },
          }}
        />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
        <ShoppingCart sx={{ cursor: 'pointer', color: '#666' }} />
        <Avatar
          sx={{
            backgroundColor: '#00BCD4',
            cursor: 'pointer',
            width: 40,
            height: 40,
          }}
          onClick={handleMenuOpen}
        >
          HV
        </Avatar>
        <Typography
          variant="body2"
          sx={{ cursor: 'pointer' }}
          onClick={handleMenuOpen}
        >
          Hargun Vohra
        </Typography>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={handleMenuClose}>View Profile</MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <LogoutOutlined sx={{ mr: 1 }} />
            Logout
          </MenuItem>
        </Menu>
        <Button
          variant="contained"
          sx={{
            backgroundColor: '#E85D2E',
            color: 'white',
            '&:hover': {
              backgroundColor: '#D64A1A',
            },
          }}
          onClick={handleMenuClose}
        >
          Logout
        </Button>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <ProductHeader />
      <Box sx={{ display: 'flex' }}>
        <Box
          sx={{
            width: '220px',
            backgroundColor: '#E85D2E',
            minHeight: 'calc(100vh - 80px)',
            padding: '20px',
          }}
        >
          {/* Sidebar Navigation for Products */}
          <Box sx={{ color: 'white' }}>
            <Box
              sx={{
                padding: '12px 16px',
                marginBottom: '10px',
                cursor: 'pointer',
                borderRadius: '4px',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Dashboard
            </Box>
            <Box
              sx={{
                padding: '12px 16px',
                marginBottom: '10px',
                cursor: 'pointer',
                borderRadius: '4px',
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
              }}
            >
              Products
            </Box>
            <Box
              sx={{
                padding: '12px 16px',
                marginBottom: '10px',
                cursor: 'pointer',
                borderRadius: '4px',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Orders
            </Box>
            <Box
              sx={{
                padding: '12px 16px',
                marginBottom: '10px',
                cursor: 'pointer',
                borderRadius: '4px',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                },
              }}
            >
              Dealers
            </Box>
          </Box>
        </Box>

        <Box
          sx={{
            flex: 1,
            padding: '40px',
          }}
        >
          <Box sx={{ display: 'flex', gap: 4 }}>
            {/* Sidebar Filter */}
            <Box sx={{ width: '220px', flexShrink: 0 }}>
              <Paper sx={{ padding: '20px', borderRadius: '8px' }}>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 'bold' }}>
                  Filter Menu
                </Typography>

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

                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 'bold' }}>
                    Manufacturers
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
            <Box sx={{ flex: 1 }}>
              <Typography variant="h5" sx={{ mb: 4, fontWeight: 'bold', textAlign: 'center' }}>
                OUR PRODUCTS
              </Typography>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : (
                <Grid container spacing={3}>
                  {products.map((product, index) => (
                    <Grid item xs={12} sm={6} md={4} lg={3} key={product.id || index}>
                      <Card
                        sx={{
                          borderRadius: '8px',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          transition: 'transform 0.2s',
                          '&:hover': {
                            transform: 'translateY(-4px)',
                          },
                        }}
                      >
                        <CardMedia
                          component="img"
                          height="200"
                          image={product.imageUrl || solarImage || 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3ESolar Panel%3C/text%3E%3C/svg%3E'}
                          alt={product.name || "Solar Panel"}
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3ESolar Panel%3C/text%3E%3C/svg%3E';
                          }}
                        />
                        <CardContent>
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
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {product.manufacturers || product.manufacturer}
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
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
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
                              Price
                            </Typography>
                            <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                              {product.formattedSellingPrice || product.price}
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size="small"
                              variant="contained"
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
                            <Button
                              size="small"
                              variant="text"
                              sx={{
                                color: '#E85D2E',
                                fontSize: '12px',
                                flex: 1,
                              }}
                            >
                              Add to Cart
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
        </Box>
      </Box>
    </Box>
  );
};

export default Products;
