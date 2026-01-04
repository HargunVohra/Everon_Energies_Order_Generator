import React, { useState } from 'react';
import { Box, useMediaQuery, useTheme } from '@mui/material';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const DashboardLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const handleMenuToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleSidebarClose = () => {
    setSidebarOpen(false);
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <Navbar onMenuToggle={handleMenuToggle} />
      <Box sx={{ display: 'flex' }}>
        {!isMobile && <Sidebar open={sidebarOpen} onClose={handleSidebarClose} />}
        {isMobile && (
          <Sidebar open={sidebarOpen} onClose={handleSidebarClose} />
        )}
        <Box
          sx={{
            flex: 1,
            padding: isMobile ? '20px' : '40px',
            overflowX: 'hidden',
          }}
        >
          {children}
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
