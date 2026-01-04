import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Chip,
  CircularProgress,
  Card,
  CardContent,
  CardActions,
  Avatar,
  Divider,
} from '@mui/material';
import {
  Edit,
  Delete,
  PersonAdd,
  VpnKey,
  Save,
  Cancel,
  Email,
  Phone,
  Person,
  CalendarToday,
  Block,
  CheckCircle,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';

// Import logo
import logo from '../assets/logo.png';

const Dealers = () => {
  const { user } = useAuth();
  const [dealers, setDealers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState(false);
  const [blockDialog, setBlockDialog] = useState(false);
  const [updateConfirmDialog, setUpdateConfirmDialog] = useState(false);
  const [selectedDealer, setSelectedDealer] = useState(null);
  const [editData, setEditData] = useState({
    fullName: '',
    email: '',
    username: '',
    phoneNumber: ''
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Check if user is admin
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  useEffect(() => {
    if (isAdmin) {
      fetchDealers();
    }
  }, [isAdmin]);

  const fetchDealers = async () => {
    try {
      setLoading(true);
      const response = await apiRequest('/admin/users?role=dealer', {
        method: 'GET'
      });

      if (response.success) {
        setDealers(response.data.users || []);
      } else {
        toast.error('Failed to fetch dealers');
      }
    } catch (error) {
      console.error('Error fetching dealers:', error);
      toast.error('Failed to fetch dealers');
    } finally {
      setLoading(false);
    }
  };

  const handleMenuOpen = (event, dealerId) => {
    // Not needed for card layout
  };

  const handleMenuClose = () => {
    // Not needed for card layout
  };

  const handleEditClick = (dealer) => {
    setSelectedDealer(dealer);
    setEditData({
      fullName: dealer.fullName || '',
      email: dealer.email || '',
      username: dealer.username || '',
      phoneNumber: dealer.phoneNumber || ''
    });
    setEditDialog(true);
  };

  const handleDeleteClick = (dealer) => {
    setSelectedDealer(dealer);
    setDeleteDialog(true);
  };

  const handlePasswordClick = (dealer) => {
    setSelectedDealer(dealer);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordDialog(true);
  };

  const handleBlockClick = (dealer) => {
    setSelectedDealer(dealer);
    setBlockDialog(true);
  };

  const handleUpdateDealer = async () => {
    try {
      if (!editData.fullName || !editData.email || !editData.username) {
        toast.error('Please fill in all required fields');
        return;
      }

      // Show confirmation dialog instead of directly updating
      setUpdateConfirmDialog(true);
    } catch (error) {
      console.error('Error preparing update:', error);
      toast.error('Error preparing update');
    }
  };

  const confirmUpdateDealer = async () => {
    try {
      setLoading(true);
      const response = await apiRequest(`/admin/users/${selectedDealer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: editData.fullName,  // Changed from fullName to full_name
          email: editData.email,
          username: editData.username,
          phonenumber: editData.phoneNumber  // Changed from phoneNumber to phonenumber
        })
      });

      if (response.success) {
        toast.success('Dealer updated successfully');
        setEditDialog(false);
        setUpdateConfirmDialog(false);
        fetchDealers(); // Refresh the list
      } else {
        toast.error(response.message || 'Failed to update dealer');
      }
    } catch (error) {
      console.error('Error updating dealer:', error);
      toast.error('Failed to update dealer');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDealer = async () => {
    try {
      setLoading(true);
      const response = await apiRequest(`/admin/users/${selectedDealer.id}`, {
        method: 'DELETE'
      });

      if (response.success) {
        toast.success('Dealer deleted successfully');
        setDeleteDialog(false);
        fetchDealers(); // Refresh the list
      } else {
        toast.error(response.message || 'Failed to delete dealer');
      }
    } catch (error) {
      console.error('Error deleting dealer:', error);
      toast.error('Failed to delete dealer');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async () => {
    try {
      if (!newPassword || !confirmPassword) {
        toast.error('Please fill in both password fields');
        return;
      }

      if (newPassword !== confirmPassword) {
        toast.error('Passwords do not match');
        return;
      }

      if (newPassword.length < 6) {
        toast.error('Password must be at least 6 characters long');
        return;
      }

      setLoading(true);
      const response = await apiRequest(`/admin/users/${selectedDealer.id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPassword: newPassword
        })
      });

      if (response.success) {
        toast.success('Password updated successfully');
        setPasswordDialog(false);
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(response.message || 'Failed to update password');
      }
    } catch (error) {
      console.error('Error updating password:', error);
      toast.error('Failed to update password');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async () => {
    try {
      setLoading(true);
      const response = await apiRequest(`/admin/users/${selectedDealer.id}/toggle-status`, {
        method: 'POST'
      });

      if (response.success) {
        const action = response.data.action;
        toast.success(`Dealer ${action} successfully`);
        setBlockDialog(false);
        fetchDealers(); // Refresh the list
      } else {
        toast.error(response.message || 'Failed to toggle dealer status');
      }
    } catch (error) {
      console.error('Error toggling dealer status:', error);
      toast.error('Failed to toggle dealer status');
    } finally {
      setLoading(false);
    }
  };

  // Generate avatar from initials
  const getAvatarText = (name) => {
    if (!name) return 'D';
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <Box sx={{ padding: '20px', textAlign: 'center' }}>
          <Typography variant="h5" color="error">
            Access Denied. Admin privileges required.
          </Typography>
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Box sx={{ padding: '20px' }}>
        {/* Header */}
        <Paper sx={{ padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            {/* <img src={logo} alt="EverOn Energies" style={{ height: '40px' }} /> */}
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
              Dealer Management
            </Typography>
          </Box>
          
          <Typography variant="body2" color="textSecondary">
            Manage all dealer accounts, update information, and reset passwords
          </Typography>
        </Paper>

        {/* Dealers Cards */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#E85D2E', mb: 3 }}>
            All Dealers ({dealers.length})
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : dealers.length === 0 ? (
            <Paper sx={{ padding: '40px', textAlign: 'center', borderRadius: '12px' }}>
              <Typography variant="body1" color="textSecondary">
                No dealers found
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={3} sx={{ justifyContent: 'center' }}>
              {dealers.map((dealer) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={dealer.id}>
                  <Card sx={{ 
                    borderRadius: '12px', 
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: '0 8px 30px rgba(0,0,0,0.15)'
                    }
                  }}>
                    <CardContent sx={{ 
                      padding: { xs: '16px', sm: '24px' },
                      flex: 1
                    }}>
                      {/* Avatar and Name */}
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                        <Avatar
                          sx={{
                            width: 60,
                            height: 60,
                            fontSize: '1.5rem',
                            backgroundColor: '#E85D2E',
                            color: 'white',
                            fontWeight: 'bold',
                            mr: 2
                          }}
                        >
                          {getAvatarText(dealer.fullName)}
                        </Avatar>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 0.5 }}>
                            {dealer.fullName || 'N/A'}
                          </Typography>
                          <Chip
                            label={dealer.isActive ? 'Active' : 'Blocked'}
                            color={dealer.isActive ? 'success' : 'error'}
                            size="small"
                          />
                        </Box>
                      </Box>

                      <Divider sx={{ my: 2 }} />

                      {/* Contact Information */}
                      <Box sx={{ mb: 2 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <Person sx={{ color: '#E85D2E', mr: 1, fontSize: '1.2rem' }} />
                          <Typography variant="body2" color="textSecondary">
                            <strong>Username:</strong> {dealer.username}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <Email sx={{ color: '#E85D2E', mr: 1, fontSize: '1.2rem' }} />
                          <Typography variant="body2" color="textSecondary">
                            <strong>Email:</strong> {dealer.email}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                          <Phone sx={{ color: '#E85D2E', mr: 1, fontSize: '1.2rem' }} />
                          <Typography variant="body2" color="textSecondary">
                            <strong>Phone:</strong> {dealer.phoneNumber || 'N/A'}
                          </Typography>
                        </Box>
                        
                        <Box sx={{ display: 'flex', alignItems: 'center' }}>
                          <CalendarToday sx={{ color: '#E85D2E', mr: 1, fontSize: '1.2rem' }} />
                          <Typography variant="body2" color="textSecondary">
                            <strong>Joined:</strong> {dealer.createdAt ? new Date(dealer.createdAt).toLocaleDateString('en-GB') : 'N/A'}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>

                    <CardActions sx={{ 
                      padding: '16px 24px', 
                      backgroundColor: '#f8f9fa'
                    }}>
                      {/* Desktop: Show all buttons with text */}
                      <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1 }}>
                        <Button
                          size="small"
                          startIcon={<Edit />}
                          onClick={() => handleEditClick(dealer)}
                          sx={{ color: '#E85D2E' }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          startIcon={<VpnKey />}
                          onClick={() => handlePasswordClick(dealer)}
                          sx={{ color: '#FF9800' }}
                        >
                          Password
                        </Button>
                        <Button
                          size="small"
                          startIcon={dealer.isActive ? <Block /> : <CheckCircle />}
                          onClick={() => handleBlockClick(dealer)}
                          sx={{ color: dealer.isActive ? '#FF5722' : '#4CAF50' }}
                        >
                          {dealer.isActive ? 'Block' : 'Unblock'}
                        </Button>
                        <Button
                          size="small"
                          startIcon={<Delete />}
                          onClick={() => handleDeleteClick(dealer)}
                          sx={{ color: '#f44336' }}
                        >
                          Delete
                        </Button>
                      </Box>

                      {/* Mobile: Show buttons in 2x2 grid */}
                      <Box sx={{ 
                        display: { xs: 'grid', sm: 'none' }, 
                        gridTemplateColumns: 'repeat(2, 1fr)',
                        gap: 1,
                        width: '100%'
                      }}>
                        <Button
                          size="small"
                          startIcon={<Edit />}
                          onClick={() => handleEditClick(dealer)}
                          sx={{ 
                            color: '#E85D2E', 
                            fontSize: '0.75rem',
                            minWidth: 'auto',
                            px: 1
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          startIcon={<VpnKey />}
                          onClick={() => handlePasswordClick(dealer)}
                          sx={{ 
                            color: '#FF9800', 
                            fontSize: '0.75rem',
                            minWidth: 'auto',
                            px: 1
                          }}
                        >
                          Pass
                        </Button>
                        <Button
                          size="small"
                          startIcon={dealer.isActive ? <Block /> : <CheckCircle />}
                          onClick={() => handleBlockClick(dealer)}
                          sx={{ 
                            color: dealer.isActive ? '#FF5722' : '#4CAF50',
                            fontSize: '0.75rem',
                            minWidth: 'auto',
                            px: 1
                          }}
                        >
                          {dealer.isActive ? 'Block' : 'Unblock'}
                        </Button>
                        <Button
                          size="small"
                          startIcon={<Delete />}
                          onClick={() => handleDeleteClick(dealer)}
                          sx={{ 
                            color: '#f44336',
                            fontSize: '0.75rem',
                            minWidth: 'auto',
                            px: 1
                          }}
                        >
                          Delete
                        </Button>
                      </Box>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>

        {/* Edit Dealer Dialog */}
        <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Edit Dealer Information</DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Full Name *"
                  value={editData.fullName}
                  onChange={(e) => setEditData({ ...editData, fullName: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Username *"
                  value={editData.username}
                  onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Email *"
                  type="email"
                  value={editData.email}
                  onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  value={editData.phoneNumber}
                  onChange={(e) => setEditData({ ...editData, phoneNumber: e.target.value })}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialog(false)} startIcon={<Cancel />}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateDealer}
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <Save />}
              sx={{ backgroundColor: '#4CAF50', '&:hover': { backgroundColor: '#45a049' } }}
            >
              {loading ? 'Updating...' : 'Update Dealer'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
          <DialogTitle>Confirm Delete</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete dealer "{selectedDealer?.fullName || selectedDealer?.username}"?
              <br /><br />
              <strong>Note:</strong> This will remove the dealer account but preserve all order history and records.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleDeleteDealer}
              variant="contained"
              color="error"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <Delete />}
            >
              {loading ? 'Deleting...' : 'Delete Dealer'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Update Password Dialog */}
        <Dialog open={passwordDialog} onClose={() => setPasswordDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Update Dealer Password</DialogTitle>
          <DialogContent>
            <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
              Update password for: {selectedDealer?.fullName || selectedDealer?.username}
            </Typography>
            <TextField
              fullWidth
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              sx={{ mb: 2 }}
              helperText="Password must be at least 6 characters long"
            />
            <TextField
              fullWidth
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={confirmPassword && newPassword !== confirmPassword}
              helperText={confirmPassword && newPassword !== confirmPassword ? "Passwords don't match" : ""}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPasswordDialog(false)} startIcon={<Cancel />}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdatePassword}
              variant="contained"
              disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
              startIcon={loading ? <CircularProgress size={20} /> : <VpnKey />}
              sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d54d1f' } }}
            >
              {loading ? 'Updating...' : 'Update Password'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Update Confirmation Dialog */}
        <Dialog open={updateConfirmDialog} onClose={() => setUpdateConfirmDialog(false)}>
          <DialogTitle>Confirm Update</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to update the information for dealer "{selectedDealer?.fullName || selectedDealer?.username}"?
            </Typography>
            <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                Changes to be made:
              </Typography>
              <Typography variant="body2"><strong>Full Name:</strong> {editData.fullName}</Typography>
              <Typography variant="body2"><strong>Username:</strong> {editData.username}</Typography>
              <Typography variant="body2"><strong>Email:</strong> {editData.email}</Typography>
              <Typography variant="body2"><strong>Phone:</strong> {editData.phoneNumber || 'N/A'}</Typography>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setUpdateConfirmDialog(false)}>Cancel</Button>
            <Button 
              onClick={confirmUpdateDealer}
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <Save />}
              sx={{ backgroundColor: '#4CAF50', '&:hover': { backgroundColor: '#45a049' } }}
            >
              {loading ? 'Updating...' : 'Confirm Update'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Block/Unblock Confirmation Dialog */}
        <Dialog open={blockDialog} onClose={() => setBlockDialog(false)}>
          <DialogTitle>
            {selectedDealer?.isActive ? 'Block Dealer' : 'Unblock Dealer'}
          </DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to {selectedDealer?.isActive ? 'block' : 'unblock'} dealer "{selectedDealer?.fullName || selectedDealer?.username}"?
            </Typography>
            {selectedDealer?.isActive && (
              <Box sx={{ mt: 2, p: 2, backgroundColor: '#fff3cd', borderRadius: 1, border: '1px solid #ffc107' }}>
                <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#856404' }}>
                  ⚠️ Warning: Blocking this dealer will:
                </Typography>
                <Typography variant="body2" sx={{ color: '#856404', mt: 1 }}>
                  • Prevent them from logging into their account
                  <br />
                  • Invalidate their current sessions
                  <br />
                  • Restrict access to all dealer functions
                </Typography>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBlockDialog(false)}>Cancel</Button>
            <Button 
              onClick={handleToggleBlock}
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : (selectedDealer?.isActive ? <Block /> : <CheckCircle />)}
              sx={{ 
                backgroundColor: selectedDealer?.isActive ? '#FF5722' : '#4CAF50', 
                '&:hover': { backgroundColor: selectedDealer?.isActive ? '#E64A19' : '#45a049' } 
              }}
            >
              {loading ? 'Processing...' : (selectedDealer?.isActive ? 'Block Dealer' : 'Unblock Dealer')}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
};

export default Dealers;