import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CircularProgress, Box } from '@mui/material';

const PublicRoute = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="100vh"
      >
        <CircularProgress />
      </Box>
    );
  }

  if (isAuthenticated && user) {
    // Redirect authenticated users to appropriate page based on role
    const userRole = user.role?.toLowerCase();
    const redirectTo = userRole === 'dealer' ? '/products' : '/dashboard';
    return <Navigate to={redirectTo} replace />;
  }

  return children;
};

export default PublicRoute;