import React, { createContext, useContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { apiRequest } from '../config/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check if user is authenticated on app load
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const data = await apiRequest('/auth/me', {
        method: 'GET',
        headers: {
          'X-Auth-Check': 'true', // Indicate this is an auth status check
        },
      });

      if (data.success && data.authenticated) {
        setUser(data.data.user);
        setIsAuthenticated(true);
        return;
      }
      
      // For any failure, set as unauthenticated
      setUser(null);
      setIsAuthenticated(false);
    } catch (error) {
      // Network errors or other issues
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (emailOrUsername, password) => {
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ emailOrUsername, password }),
      });

      if (data.success) {
        setUser(data.data.user);
        setIsAuthenticated(true);
        const userName = data.data.user.fullName || data.data.user.username || 'User';
        toast.success(`Login successful! Welcome back, ${userName}.`);
        
        // Use the redirectTo from server response
        const redirectTo = data.data.redirectTo || '/dashboard';
        
        return { success: true, data: { ...data.data, redirectTo } };
      } else {
        const errorMessage = data.message || 'Login failed';
        toast.error(errorMessage);
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      const errorMessage = 'Unable to connect to server. Please check your connection.';
      toast.error(errorMessage);
      return { success: false, message: errorMessage };
    }
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      // Still logout locally even if server request fails
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const forgotPassword = async (email) => {
    try {
      const data = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      
      if (data.success) {
        toast.success(data.message || 'Password reset code sent to your email');
        return { success: true, message: data.message, data: data.data };
      } else {
        // Handle specific error cases
        const errorMessage = data.message || 'Failed to send reset code';
        
        // Show user-friendly error message
        if (data.code === 'EMAIL_NOT_FOUND') {
          toast.error('Email address not found. Please check your email and try again.', {
            autoClose: 7000, // Show error longer
          });
        } else {
          toast.error(errorMessage, {
            autoClose: 7000, // Show error longer
          });
        }
        
        return { success: false, message: errorMessage, code: data.code };
      }
    } catch (error) {
      // Network or other unexpected errors
      console.error('Forgot password network error:', error);
      const errorMessage = 'Unable to connect to server. Please check your connection and try again.';
      toast.error(errorMessage);
      return { success: false, message: errorMessage };
    }
  };

  const verifyOTP = async (email, otp) => {
    try {
      const data = await apiRequest('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
      
      if (data.success) {
        toast.success(data.message || 'OTP verified successfully');
        return { success: true, message: data.message, data: data.data };
      } else {
        const errorMessage = data.message || 'Invalid or expired OTP';
        toast.error(errorMessage);
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      const errorMessage = 'Unable to connect to server. Please check your connection.';
      toast.error(errorMessage);
      return { success: false, message: errorMessage };
    }
  };

  const resetPassword = async (email, otp, newPassword) => {
    try {
      const data = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, otp, newPassword }),
      });
      
      if (data.success) {
        toast.success(data.message || 'Password reset successful');
        return { success: true, message: data.message, data: data.data };
      } else {
        const errorMessage = data.message || 'Failed to reset password';
        toast.error(errorMessage);
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      const errorMessage = 'Unable to connect to server. Please check your connection.';
      toast.error(errorMessage);
      return { success: false, message: errorMessage };
    }
  };

  // Update user data (for profile updates)
  const updateUser = (userData) => {
    setUser(userData);
  };

  const value = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    forgotPassword,
    verifyOTP,
    resetPassword,
    checkAuthStatus,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};