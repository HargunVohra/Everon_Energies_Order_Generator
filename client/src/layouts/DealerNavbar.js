import React, { useState, useRef } from 'react';
import {
  Box,
  TextField,
  Button,
  Avatar,
  Menu,
  MenuItem,
  Typography,
  InputAdornment,
  Badge,
} from '@mui/material';
import {
  Search,
  ShoppingCart,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';
import { generateAvatarProps } from '../utils/avatarUtils';
import { useCart } from '../contexts/CartContext';
import LogoutConfirmDialog from '../components/LogoutConfirmDialog';

const DealerNavbar = ({ searchQuery, handleSearchChange }) => {
  const { user, logout } = useAuth();
  const { getTotalItems } = useCart();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const userInfoRef = useRef(null);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogoutClick = () => {
    handleMenuClose();
    setLogoutDialogOpen(true);
  };

  const handleLogoutConfirm = () => {
    setLogoutDialogOpen(false);
    logout();
  };

  const handleLogoutCancel = () => {
    setLogoutDialogOpen(false);
  };

  const handleProfileClick = () => {
    handleMenuClose();
    navigate('/profile');
  };

  const handleCartClick = () => {
    navigate('/cart');
  };

  return (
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
                  fontSize: '0.75rem',
                  fontWeight: 400,
                }}
                onClick={handleMenuOpen}
              />
              <Typography
                variant="body2"
                sx={{ cursor: 'pointer', fontSize: '0.875rem', display: 'none' }}
                onClick={handleMenuOpen}
              >
                {user?.fullName || user?.username || 'Dealer'}
              </Typography>
            </Box>
          </Box>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'left',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'left',
            }}
            slotProps={{
              paper: {
                sx: {
                  minWidth: 150,
                  marginTop: '4px',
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
                fontSize: '0.875rem',
                fontWeight: 400,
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
              horizontal: 'left',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'left',
            }}
            slotProps={{
              paper: {
                sx: {
                  minWidth: 150,
                  marginTop: '4px',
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
      
      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onClose={handleLogoutCancel}
        onConfirm={handleLogoutConfirm}
      />
    </Box>
  );
};

export default DealerNavbar;