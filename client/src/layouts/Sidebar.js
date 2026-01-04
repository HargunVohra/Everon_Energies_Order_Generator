import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Drawer, useMediaQuery, useTheme } from '@mui/material';
import { useAuth } from '../contexts/AuthContext';

const Sidebar = ({ open, onClose }) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user } = useAuth();

  // Role-based menu items
  const getMenuItems = () => {
    const userRole = user?.role?.toLowerCase();
    
    if (userRole === 'admin') {
      return [
        { label: 'Dashboard', path: '/dashboard' },
        { label: 'Products', path: '/admin/products' },
        { label: 'Orders', path: '/orders' },
        { label: 'Dealers', path: '/dealers' },
      ];
    } else if (userRole === 'dealer') {
      return [
        { label: 'Products', path: '/products' },
      ];
    }
    
    // Default fallback
    return [
      { label: 'Dashboard', path: '/dashboard' },
    ];
  };

  const menuItems = getMenuItems();

  const sidebarContent = (
    <Box
      sx={{
        backgroundColor: '#E85D2E',
        minHeight: '100vh',
        padding: '20px',
      }}
    >
      {menuItems.map((item) => (
        <Box
          key={item.label}
          sx={{
            padding: '12px 16px',
            color: 'white',
            marginBottom: '10px',
            cursor: 'pointer',
            borderRadius: '4px',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
          }}
          onClick={() => {
            navigate(item.path);
            if (isMobile) onClose();
          }}
        >
          {item.label}
        </Box>
      ))}
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        anchor="left"
        open={open}
        onClose={onClose}
        sx={{
          '& .MuiDrawer-paper': {
            width: '220px',
            backgroundColor: '#E85D2E',
          },
        }}
      >
        <Box sx={{ pt: 2 }}>
          {sidebarContent}
        </Box>
      </Drawer>
    );
  }

  return (
    <Box
      sx={{
        width: '220px',
        backgroundColor: '#E85D2E',
        minHeight: 'calc(100vh - 80px)',
        padding: '20px',
      }}
    >
      {menuItems.map((item) => (
        <Box
          key={item.label}
          sx={{
            padding: '12px 16px',
            color: 'white',
            marginBottom: '10px',
            cursor: 'pointer',
            borderRadius: '4px',
            '&:hover': {
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
          }}
          onClick={() => navigate(item.path)}
        >
          {item.label}
        </Box>
      ))}
    </Box>
  );
};

export default Sidebar;
