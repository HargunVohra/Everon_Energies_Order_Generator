import React from 'react';
import { Box, Typography } from '@mui/material';

const AuthFooter = () => {
  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        padding: { xs: '12px 16px', sm: '16px 24px' },
        textAlign: 'center',
        zIndex: 1000,
        // Prevent layout shifts and ResizeObserver issues
        userSelect: 'none', // Disable text selection
        pointerEvents: 'none', // Make footer non-interactive
        // Fixed height to prevent resize calculations
        minHeight: { xs: '44px', sm: '52px' },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Typography
        variant="body2"
        sx={{
          color: 'rgba(255, 255, 255, 0.9)',
          fontSize: { xs: '12px', sm: '14px' },
          fontWeight: 400,
          letterSpacing: '0.5px',
          // Ensure consistent sizing to prevent layout shifts
          lineHeight: 1.2,
          margin: 0,
          padding: 0,
          whiteSpace: 'nowrap', // Prevent text wrapping
        }}
      >
        Developed by{' '}
        <Box
          component="span"
          sx={{
            fontWeight: 600,
            color: '#E85D2E',
            textShadow: '0 0 10px rgba(232, 93, 46, 0.3)',
          }}
        >
          H M IT Solutions
        </Box>
      </Typography>
    </Box>
  );
};

export default AuthFooter;