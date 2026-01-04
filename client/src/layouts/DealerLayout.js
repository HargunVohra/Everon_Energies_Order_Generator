import React from 'react';
import { Box } from '@mui/material';
import DealerNavbar from './DealerNavbar';

const DealerLayout = ({ children }) => {
  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <DealerNavbar />
      <Box sx={{ padding: '20px' }}>
        {children}
      </Box>
    </Box>
  );
};

export default DealerLayout;