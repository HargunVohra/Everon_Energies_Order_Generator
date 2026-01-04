import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const RoleBasedRedirect = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  // Redirect based on user role
  const userRole = user?.role?.toLowerCase();
  
  if (userRole === 'dealer') {
    return <Navigate to="/products" />;
  } else if (userRole === 'admin') {
    return <Navigate to="/dashboard" />;
  }
  
  // Default fallback
  return <Navigate to="/dashboard" />;
};

export default RoleBasedRedirect;