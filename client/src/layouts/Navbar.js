import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Avatar,
  Menu,
  MenuItem,
  Button,
  Typography,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { LogoutOutlined, Menu as MenuIcon } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import LogoutConfirmDialog from '../components/LogoutConfirmDialog';

import logo from '../assets/logo.png';
import { generateAvatarProps } from '../utils/avatarUtils';

const Navbar = ({ onMenuToggle }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = React.useState(false);

  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleProfileClick = () => {
    
    try {
      handleMenuClose();
      navigate('/profile');
    } catch (error) {
    }
  };

  const handleLogoutClick = () => {
    handleMenuClose();
    setLogoutDialogOpen(true);
  };

  const handleLogoutConfirm = async () => {
    setLogoutDialogOpen(false);
    await logout();
    navigate('/login');
  };

  const handleLogoutCancel = () => {
    setLogoutDialogOpen(false);
  };

  return (
    <Box
      sx={{
        backgroundColor: 'white',
        padding: { xs: '15px 20px', sm: '20px 40px' },
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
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
        
        {/* Hamburger and User Info Row */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <IconButton
            onClick={onMenuToggle}
            sx={{ color: '#E85D2E' }}
          >
            <MenuIcon />
          </IconButton>
          
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box 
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
                onClick={(e) => {
                  handleMenuOpen(e);
                }}
              />
              <Typography 
                variant="body2" 
                sx={{ cursor: 'pointer', fontSize: '0.875rem', display: 'none' }}
                onClick={(e) => {
                  handleMenuOpen(e);
                }}
              >
                {user?.fullName || user?.username || 'User'}
              </Typography>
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
      </Box>

      {/* Desktop Layout */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {isMobile && (
            <IconButton
              onClick={onMenuToggle}
              sx={{ color: '#E85D2E', mr: 1 }}
            >
              <MenuIcon />
            </IconButton>
          )}
          <img
            src={logo}
            alt="EverOn Energies"
            style={{ height: '50px' }}
          />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box 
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
              onClick={(e) => {
                handleMenuOpen(e);
              }}
            />
            <Typography 
              variant="body2" 
              sx={{ cursor: 'pointer' }}
              onClick={(e) => {
                handleMenuOpen(e);
              }}
            >
              {user?.fullName || user?.username || 'User'}
            </Typography>
          </Box>
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleMenuClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'center',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'center',
            }}
            sx={{
              zIndex: 9999,
              '& .MuiPaper-root': {
                minWidth: 150,
                marginTop: '24px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                zIndex: 9999,
              },
            }}
          >
            <MenuItem onClick={(e) => {
              handleProfileClick();
            }}>View Profile</MenuItem>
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

export default Navbar;
