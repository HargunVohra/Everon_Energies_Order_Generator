import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { CircularProgress, Box } from '@mui/material';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();

  // console.log('🔍 ProtectedRoute - Path:', location.pathname, 'User:', user?.username, 'Role:', user?.role, 'Authenticated:', isAuthenticated);

  if (isLoading) {
    // console.log('🔍 ProtectedRoute - Loading...');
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

  if (!isAuthenticated) {
    // console.log('🔍 ProtectedRoute - Not authenticated, redirecting to login');
    // Redirect to login page with return url
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // console.log('🔍 ProtectedRoute - Authenticated, rendering children');
  return children;
};

export default ProtectedRoute;