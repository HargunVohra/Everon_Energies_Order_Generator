import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import RoleBasedRoute from './components/RoleBasedRoute';
import RoleBasedRedirect from './components/RoleBasedRedirect';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import OTPVerification from './pages/OTPVerification';
import ChangePassword from './pages/ChangePassword';
import Dashboard from './pages/Dashboard';
import AdminProducts from './pages/AdminProducts';
import DealerProducts from './pages/DealerProducts';
import Cart from './pages/Cart';
import Orders from './pages/Orders';
import Profile from './pages/Profile';
import Dealers from './pages/Dealers';
import './styles/global.css';
import 'react-toastify/dist/ReactToastify.css';

const theme = createTheme({
  palette: {
    primary: {
      main: '#E85D2E',
    },
    secondary: {
      main: '#FF9800',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <CartProvider>
          <Router>
          <Routes>
            <Route path="/" element={<RoleBasedRedirect />} />
            
            {/* Public Routes - redirect to dashboard if authenticated */}
            <Route 
              path="/login" 
              element={
                <PublicRoute>
                  <Login />
                </PublicRoute>
              } 
            />
            <Route 
              path="/forgot-password" 
              element={
                <PublicRoute>
                  <ForgotPassword />
                </PublicRoute>
              } 
            />
            <Route 
              path="/otp-verification" 
              element={
                <PublicRoute>
                  <OTPVerification />
                </PublicRoute>
              } 
            />
            <Route 
              path="/change-password" 
              element={
                <PublicRoute>
                  <ChangePassword />
                </PublicRoute>
              } 
            />
            
            {/* Private Routes - require authentication */}
            <Route 
              path="/dashboard" 
              element={
                <RoleBasedRoute allowedRoles={['admin']} redirectTo="/products">
                  <Dashboard />
                </RoleBasedRoute>
              } 
            />
            
            {/* Admin Products - Only admins can access */}
            <Route 
              path="/admin/products" 
              element={
                <RoleBasedRoute allowedRoles={['admin']} redirectTo="/products">
                  <AdminProducts />
                </RoleBasedRoute>
              } 
            />
            
            {/* Orders Management - Only admins can access */}
            <Route 
              path="/orders" 
              element={
                <RoleBasedRoute allowedRoles={['admin']} redirectTo="/products">
                  <Orders />
                </RoleBasedRoute>
              } 
            />
            
            {/* Dealers Management - Only admins can access */}
            <Route 
              path="/dealers" 
              element={
                <RoleBasedRoute allowedRoles={['admin']} redirectTo="/products">
                  <Dealers />
                </RoleBasedRoute>
              } 
            />
            
            {/* Dealer Products - Only dealers can access */}
            <Route 
              path="/products" 
              element={
                <RoleBasedRoute allowedRoles={['dealer']} redirectTo="/dashboard">
                  <DealerProducts />
                </RoleBasedRoute>
              } 
            />
            
            {/* Cart - Only dealers can access */}
            <Route 
              path="/cart" 
              element={
                <RoleBasedRoute allowedRoles={['dealer']} redirectTo="/dashboard">
                  <Cart />
                </RoleBasedRoute>
              } 
            />
            
            {/* Profile - Both admin and dealer can access */}
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } 
            />
          </Routes>
          
          {/* Toast Container */}
          <ToastContainer
            position="top-right"
            autoClose={5000}
            hideProgressBar={false}
            newestOnTop={false}
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
        </Router>
        </CartProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
