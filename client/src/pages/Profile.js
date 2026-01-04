import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Avatar,
  Button,
  Grid,
  Card,
  CardContent,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Divider,
  Chip,
  Stepper,
  Step,
  StepLabel,
  CircularProgress,
} from '@mui/material';
import {
  Edit,
  PersonAdd,
  AdminPanelSettings,
  Store,
  Email,
  Phone,
  Badge,
  Save,
  Cancel,
  Send,
  VerifiedUser,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';

// Import logo
import logo from '../assets/logo.png';

const Profile = () => {
  const { user, updateUser } = useAuth();
  
  // console.log('🔍 Profile component loaded - User:', user?.username, 'Role:', user?.role);
  
  // Add error boundary check
  if (!user) {
    // console.log('❌ No user found in Profile component');
    return (
      <DashboardLayout>
        <Box sx={{ padding: '20px', textAlign: 'center' }}>
          <Typography variant="h5" color="error">
            Loading user data...
          </Typography>
        </Box>
      </DashboardLayout>
    );
  }
  
  const [editMode, setEditMode] = useState(false);
  const [profileData, setProfileData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    username: ''
  });
  
  // User creation states
  const [createUserDialog, setCreateUserDialog] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [newUserData, setNewUserData] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    username: '',
    role: 'dealer'
  });
  const [otpData, setOtpData] = useState({
    email: '',
    code: ['', '', '', ''],
    tempUserData: null
  });
  
  const [profilePicture, setProfilePicture] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [changePasswordConfirmDialog, setChangePasswordConfirmDialog] = useState(false);
  const [changePasswordDialog, setChangePasswordDialog] = useState(false);
  const [passwordStep, setPasswordStep] = useState(0); // 0: otp, 1: new password
  const [passwordData, setPasswordData] = useState({
    otp: ['', '', '', ''],
    newPassword: '',
    confirmPassword: ''
  });

  const steps = ['User Details', 'OTP Verification', 'Account Created'];

  // Initialize profile data
  useEffect(() => {
    if (user) {
      setProfileData({
        fullName: user.fullName || '',
        email: user.email || '',
        phoneNumber: user.phoneNumber || '',
        username: user.username || ''
      });
    }
  }, [user]);

  // Generate avatar from initials
  const getAvatarText = (name) => {
    if (!name) return 'U';
    const names = name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Handle profile update
  const handleSaveProfile = () => {
    setConfirmDialog(true);
  };

  const confirmProfileUpdate = async () => {
    try {
      // console.log('🔄 Starting profile update with data:', profileData);
      
      // For dealers, only send fullName, username, and phoneNumber
      // For admins, send all fields including email
      let updateData = {
        fullName: profileData.fullName,
        username: profileData.username,
        phoneNumber: profileData.phoneNumber
      };

      // Only include email for admins
      if (isAdmin) {
        updateData.email = profileData.email;
      }

      // console.log('📤 Sending update data:', updateData);
      
      const response = await apiRequest('/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });

      // console.log('📥 Profile update response:', response);
      // console.log('📥 Response success:', response?.success);
      // console.log('📥 Response type:', typeof response);

      if (response && response.success === true) {
        // console.log('✅ Profile update successful, updating user context');
        updateUser(response.data.user);
        setEditMode(false);
        setConfirmDialog(false);
        toast.success('Profile updated successfully');
      } else {
        // console.error('❌ Profile update failed - Response:', response);
        // console.error('❌ Success field:', response?.success);
        // console.error('❌ Message field:', response?.message);
        setConfirmDialog(false);
        toast.error(response?.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('❌ Error updating profile:', error);
      setConfirmDialog(false);
      toast.error('Failed to update profile');
    }
  };

  // Handle change password functionality
  const handleChangePasswordRequest = () => {
    setChangePasswordConfirmDialog(true);
  };

  const handleConfirmChangePassword = async () => {
    try {
      setChangePasswordConfirmDialog(false);
      setLoading(true);
      
      // Send OTP to user's email using the new authenticated endpoint
      const response = await apiRequest('/auth/change-password-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.success) {
        toast.success('OTP sent to your email');
        setPasswordStep(0); // Start with OTP step
        setChangePasswordDialog(true);
      } else {
        toast.error(response.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      toast.error('Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPasswordOTP = async () => {
    try {
      const otpValue = passwordData.otp.join('');
      if (!otpValue || otpValue.length !== 4) {
        toast.error('Please enter a valid 4-digit OTP');
        return;
      }

      setLoading(true);
      // Just move to password step - verification will happen when changing password
      setPasswordStep(1);
      toast.success('Please enter your new password');
    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast.error('Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      if (passwordData.newPassword !== passwordData.confirmPassword) {
        toast.error("Passwords don't match");
        return;
      }

      if (passwordData.newPassword.length < 6) {
        toast.error("Password must be at least 6 characters long");
        return;
      }

      setLoading(true);
      const response = await apiRequest('/auth/change-password-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otp: passwordData.otp.join(''),
          newPassword: passwordData.newPassword
        })
      });

      if (response.success) {
        toast.success('Password changed successfully');
        setChangePasswordDialog(false);
        setPasswordStep(0);
        setPasswordData({ otp: ['', '', '', ''], newPassword: '', confirmPassword: '' });
      } else {
        toast.error(response.message || 'Failed to change password');
      }
    } catch (error) {
      console.error('Error changing password:', error);
      toast.error('Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const resetChangePasswordDialog = () => {
    setChangePasswordDialog(false);
    setPasswordStep(0);
    setPasswordData({ otp: ['', '', '', ''], newPassword: '', confirmPassword: '' });
  };

  // Handle password OTP input changes
  const handlePasswordOtpChange = (index, value) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newOtp = [...passwordData.otp];
      newOtp[index] = value;
      setPasswordData({ ...passwordData, otp: newOtp });

      // Move to next input automatically
      if (value !== '' && index < 3) {
        document.getElementById(`pwd-otp-${index + 1}`)?.focus();
      }
    }
  };

  const handlePasswordOtpBackspace = (index, e) => {
    if (e.key === 'Backspace' && passwordData.otp[index] === '' && index > 0) {
      document.getElementById(`pwd-otp-${index - 1}`)?.focus();
    }
  };

  // Reset create user dialog
  const resetCreateUserDialog = () => {
    setCreateUserDialog(false);
    setCurrentStep(0);
    setLoading(false);
    setNewUserData({
      fullName: '',
      email: '',
      phoneNumber: '',
      username: '',
      role: 'dealer'
    });
    setOtpData({
      email: '',
      code: ['', '', '', ''],
      tempUserData: null
    });
  };

  // Step 1: Send user details and get OTP
  const handleSendOTP = async () => {
    try {
      // Validate required fields
      if (!newUserData.fullName || !newUserData.username || !newUserData.email || !newUserData.role) {
        toast.error('Please fill in all required fields');
        return;
      }

      setLoading(true);

      const response = await apiRequest('/auth/create-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserData)
      });

      if (response.success) {
        setOtpData({
          email: response.data.email,
          code: ['', '', '', ''],
          tempUserData: response.data.tempUserData
        });
        setCurrentStep(1);
        toast.success('OTP sent to user email successfully');
      } else {
        toast.error(response.message || 'Failed to send OTP');
      }
    } catch (error) {
      console.error('Error sending OTP:', error);
      toast.error('Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP and create user
  const handleVerifyOTP = async () => {
    try {
      const otpValue = otpData.code.join('');
      if (!otpValue || otpValue.length !== 4) {
        toast.error('Please enter a valid 4-digit OTP');
        return;
      }

      setLoading(true);

      const response = await apiRequest('/auth/verify-user-creation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: otpData.email,
          otpCode: otpValue,
          userData: otpData.tempUserData
        })
      });

      if (response.success) {
        setCurrentStep(2);
        toast.success('Account created successfully');
        
        // Auto-close dialog after 3 seconds
        setTimeout(() => {
          resetCreateUserDialog();
        }, 3000);
      } else {
        toast.error(response.message || 'Failed to verify OTP');
      }
    } catch (error) {
      console.error('Error verifying OTP:', error);
      toast.error('Failed to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  // Handle OTP input changes
  const handleOtpChange = (index, value) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newOtp = [...otpData.code];
      newOtp[index] = value;
      setOtpData({ ...otpData, code: newOtp });

      // Move to next input automatically
      if (value !== '' && index < 3) {
        document.getElementById(`otp-${index + 1}`).focus();
      }
    }
  };

  const handleOtpBackspace = (index, e) => {
    if (e.key === 'Backspace' && otpData.code[index] === '' && index > 0) {
      document.getElementById(`otp-${index - 1}`).focus();
    }
  };

  return (
    <DashboardLayout>
      <Box sx={{ padding: { xs: '15px', sm: '20px' } }}>
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', color: '#E85D2E', mb: 2 }}>
            {isAdmin ? 'Profile Management' : 'My Profile'}
          </Typography>
          
          {isAdmin && (
            <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 }, alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<PersonAdd />}
                onClick={() => {
                  setNewUserData({ ...newUserData, role: 'dealer' });
                  setCreateUserDialog(true);
                }}
                sx={{ 
                  backgroundColor: '#4CAF50', 
                  '&:hover': { backgroundColor: '#45a049' },
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  padding: { xs: '6px 12px', sm: '8px 16px' }
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  CREATE NEW DEALER
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  NEW DEALER
                </Box>
              </Button>
              
              <Button
                variant="contained"
                startIcon={<AdminPanelSettings />}
                onClick={() => {
                  setNewUserData({ ...newUserData, role: 'admin' });
                  setCreateUserDialog(true);
                }}
                sx={{ 
                  backgroundColor: '#FF9800', 
                  '&:hover': { backgroundColor: '#F57C00' },
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  padding: { xs: '6px 12px', sm: '8px 16px' }
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  CREATE NEW ADMIN
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  NEW ADMIN
                </Box>
              </Button>
            </Box>
          )}
        </Box>

        <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          {/* Left Column - Profile Card */}
          <Box sx={{ 
            width: { xs: '100%', sm: '100%', md: 'calc(30% - 12px)', lg: 'calc(28% - 12px)' },
            flexShrink: 0
          }}>
            <Card sx={{ 
              borderRadius: '12px', 
              boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
              background: 'linear-gradient(135deg, #E85D2E 0%, #d54d1f 100%)',
              color: 'white'
            }}>
              <CardContent sx={{ padding: { xs: '24px', sm: '30px' }, textAlign: 'center' }}>
                {/* Avatar */}
                <Box sx={{ position: 'relative', display: 'inline-block', mb: 2 }}>
                  <Avatar
                    sx={{
                      width: { xs: 100, sm: 120 },
                      height: { xs: 100, sm: 120 },
                      fontSize: { xs: '1.75rem', sm: '2rem' },
                      backgroundColor: 'rgba(255,255,255,0.3)',
                      color: 'white',
                      fontWeight: 'bold',
                      border: '4px solid white'
                    }}
                  >
                    {getAvatarText(user?.fullName)}
                  </Avatar>
                </Box>

                {/* User Name */}
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {user?.fullName || 'User Name'}
                </Typography>
                
                {/* Role Chip */}
                <Chip
                  icon={isAdmin ? <AdminPanelSettings /> : <Store />}
                  label={isAdmin ? 'Administrator' : 'Dealer'}
                  sx={{ 
                    mb: 2, 
                    fontWeight: 'bold',
                    backgroundColor: 'rgba(255,255,255,0.3)',
                    color: 'white',
                    '& .MuiChip-icon': { color: 'white !important' }
                  }}
                />

                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.3)' }} />

                {/* Change Password Button */}
                <Button
                  variant="contained"
                  fullWidth
                  onClick={handleChangePasswordRequest}
                  sx={{ 
                    backgroundColor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    fontWeight: 'bold',
                    mb: 2,
                    '&:hover': { 
                      backgroundColor: 'rgba(255,255,255,0.3)'
                    }
                  }}
                >
                  CHANGE PASSWORD
                </Button>

                <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.3)' }} />

                {/* Account Details */}
                <Box sx={{ textAlign: 'left' }}>
                  <Typography variant="body2" sx={{ mb: 1, fontWeight: 'bold' }}>
                    Account Details
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Email sx={{ fontSize: '1.2rem' }} />
                    <Typography variant="body2">
                      {user?.email}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Badge sx={{ fontSize: '1.2rem' }} />
                    <Typography variant="body2">
                      {user?.username}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Phone sx={{ fontSize: '1.2rem' }} />
                    <Typography variant="body2">
                      {user?.phoneNumber || 'Not provided'}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>

          {/* Right Column - Profile Information */}
          <Box sx={{ 
            width: { xs: '100%', sm: '100%', md: 'calc(70% - 12px)', lg: 'calc(72% - 12px)' },
            flex: 1
          }}>
            {/* Profile Information Card */}
            <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', mb: 3 }}>
              <CardContent sx={{ padding: { xs: '20px', sm: '30px' } }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                    Profile Information
                  </Typography>
                  {!editMode ? (
                    <Button
                      variant="contained"
                      startIcon={<Edit />}
                      onClick={() => setEditMode(true)}
                      sx={{ 
                        backgroundColor: '#E85D2E',
                        '&:hover': { backgroundColor: '#d54d1f' },
                        fontSize: { xs: '0.75rem', sm: '0.875rem' },
                        padding: { xs: '6px 12px', sm: '8px 16px' }
                      }}
                    >
                      <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                        EDIT PROFILE
                      </Box>
                      <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                        EDIT
                      </Box>
                    </Button>
                  ) : editMode ? (
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      <Button
                        variant="contained"
                        startIcon={<Save />}
                        onClick={handleSaveProfile}
                        sx={{ 
                          backgroundColor: '#4CAF50', 
                          '&:hover': { backgroundColor: '#45a049' },
                          fontSize: { xs: '0.75rem', sm: '0.875rem' },
                          padding: { xs: '6px 12px', sm: '8px 16px' }
                        }}
                      >
                        Save
                      </Button>
                      <Button
                        variant="outlined"
                        startIcon={<Cancel />}
                        onClick={() => {
                          setEditMode(false);
                          setProfileData({
                            fullName: user.fullName || '',
                            email: user.email || '',
                            phoneNumber: user.phoneNumber || '',
                            username: user.username || ''
                          });
                        }}
                        sx={{ 
                          fontSize: { xs: '0.75rem', sm: '0.875rem' },
                          padding: { xs: '6px 12px', sm: '8px 16px' }
                        }}
                      >
                        Cancel
                      </Button>
                    </Box>
                  ) : null}
                </Box>

                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Full Name"
                      value={profileData.fullName}
                      onChange={(e) => setProfileData({ ...profileData, fullName: e.target.value })}
                      disabled={!editMode}
                      size="small"
                      slotProps={{
                        input: {
                          startAdornment: <Badge sx={{ color: '#E85D2E', mr: 1 }} />
                        }
                      }}
                    />
                  </Grid>
                  
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Username"
                      value={profileData.username}
                      onChange={(e) => setProfileData({ ...profileData, username: e.target.value })}
                      disabled={!editMode}
                      size="small"
                      slotProps={{
                        input: {
                          startAdornment: <Badge sx={{ color: '#E85D2E', mr: 1 }} />
                        }
                      }}
                    />
                  </Grid>
                  
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Email"
                      type="email"
                      value={profileData.email}
                      onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                      disabled={!editMode || !isAdmin}
                      helperText={!isAdmin ? "Email can only be changed by administrators" : ""}
                      size="small"
                      slotProps={{
                        input: {
                          startAdornment: <Email sx={{ color: '#E85D2E', mr: 1 }} />
                        }
                      }}
                    />
                  </Grid>
                  
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      value={profileData.phoneNumber}
                      onChange={(e) => setProfileData({ ...profileData, phoneNumber: e.target.value })}
                      disabled={!editMode}
                      size="small"
                      slotProps={{
                        input: {
                          startAdornment: <Phone sx={{ color: '#E85D2E', mr: 1 }} />
                        }
                      }}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* Security Information Card */}
            <Card sx={{ borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
              <CardContent sx={{ padding: { xs: '20px', sm: '30px' } }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                  <Box sx={{ 
                    backgroundColor: '#E85D2E',
                    borderRadius: '50%',
                    padding: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Store sx={{ color: 'white', fontSize: '1.5rem' }} />
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
                      Your account is protected
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                      Your profile information is secure. Use the "Change Password" button to update your credentials regularly.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                      <Chip
                        icon={<span style={{ color: '#4CAF50' }}>●</span>}
                        label="Email Verified"
                        variant="outlined"
                        size="small"
                        sx={{ borderColor: '#4CAF50', color: '#4CAF50' }}
                      />
                      <Chip
                        icon={<span style={{ color: '#4CAF50' }}>●</span>}
                        label="Phone Verified"
                        variant="outlined"
                        size="small"
                        sx={{ borderColor: '#4CAF50', color: '#4CAF50' }}
                      />
                    </Box>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </Box>

        {/* Create User Dialog with Stepper */}
        <Dialog open={createUserDialog} onClose={resetCreateUserDialog} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
            Create New {newUserData.role === 'admin' ? 'Administrator' : 'Dealer'}
          </DialogTitle>
          
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <Stepper activeStep={currentStep} alternativeLabel>
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              <Box sx={{ mt: 4 }}>
                {/* Step 1: User Details */}
                {currentStep === 0 && (
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Full Name *"
                        value={newUserData.fullName}
                        onChange={(e) => setNewUserData({ ...newUserData, fullName: e.target.value })}
                        required
                      />
                    </Grid>
                    
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Username *"
                        value={newUserData.username}
                        onChange={(e) => setNewUserData({ ...newUserData, username: e.target.value })}
                        required
                      />
                    </Grid>
                    
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        label="Phone Number"
                        value={newUserData.phoneNumber}
                        onChange={(e) => setNewUserData({ ...newUserData, phoneNumber: e.target.value })}
                      />
                    </Grid>
                    
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        label="Email *"
                        type="email"
                        value={newUserData.email}
                        onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                        required
                      />
                    </Grid>
                    
                    {/* Role is already set by the button clicked, so no dropdown needed */}
                    <Grid item xs={12}>
                      <Box sx={{ 
                        p: 2, 
                        backgroundColor: '#f5f5f5', 
                        borderRadius: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}>
                        {newUserData.role === 'admin' ? <AdminPanelSettings /> : <PersonAdd />}
                        <Typography variant="body1">
                          Creating: <strong>{newUserData.role === 'admin' ? 'Administrator' : 'Dealer'}</strong>
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                )}

                {/* Step 2: OTP Verification */}
                {currentStep === 1 && (
                  <Box sx={{ textAlign: 'center', py: 3 }}>
                    <Send sx={{ fontSize: 60, color: '#E85D2E', mb: 2 }} />
                    <Typography variant="h6" sx={{ mb: 2 }}>
                      OTP Sent to {otpData.email}
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                      Please ask the user to check their email and provide the 4-digit OTP code.
                    </Typography>
                    
                    <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mb: 2 }}>
                      {otpData.code.map((digit, index) => (
                        <TextField
                          key={index}
                          id={`otp-${index}`}
                          value={digit}
                          onChange={(e) => handleOtpChange(index, e.target.value)}
                          onKeyDown={(e) => handleOtpBackspace(index, e)}
                          slotProps={{
                            htmlInput: {
                              maxLength: 1,
                              style: { 
                                textAlign: 'center', 
                                fontSize: '1.5rem', 
                                fontWeight: 'bold',
                                width: '50px',
                                height: '50px'
                              }
                            }
                          }}
                          sx={{
                            width: '60px',
                            '& .MuiOutlinedInput-root': {
                              '& fieldset': {
                                borderColor: '#E85D2E',
                                borderWidth: '2px'
                              },
                              '&:hover fieldset': {
                                borderColor: '#d54d1f'
                              },
                              '&.Mui-focused fieldset': {
                                borderColor: '#E85D2E'
                              }
                            }
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                )}

                {/* Step 3: Success */}
                {currentStep === 2 && (
                  <Box sx={{ textAlign: 'center', py: 3 }}>
                    <VerifiedUser sx={{ fontSize: 80, color: '#4CAF50', mb: 2 }} />
                    <Typography variant="h5" sx={{ mb: 2, color: '#4CAF50' }}>
                      Account Created Successfully!
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 2 }}>
                      The user has been created and login credentials have been sent to their email.
                    </Typography>
                    <Typography variant="body2" color="textSecondary">
                      This dialog will close automatically in a few seconds.
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          </DialogContent>
          
          <DialogActions>
            {currentStep === 0 && (
              <>
                <Button onClick={resetCreateUserDialog}>Cancel</Button>
                <Button 
                  onClick={handleSendOTP}
                  variant="contained"
                  disabled={loading}
                  startIcon={loading ? <CircularProgress size={20} /> : <Send />}
                  sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d54d1f' } }}
                >
                  {loading ? 'Sending OTP...' : 'Send OTP'}
                </Button>
              </>
            )}
            
            {currentStep === 1 && (
              <>
                <Button onClick={() => setCurrentStep(0)}>Back</Button>
                <Button 
                  onClick={handleVerifyOTP}
                  variant="contained"
                  disabled={loading || otpData.code.join('').length !== 4}
                  startIcon={loading ? <CircularProgress size={20} /> : <VerifiedUser />}
                  sx={{ backgroundColor: '#4CAF50', '&:hover': { backgroundColor: '#45a049' } }}
                >
                  {loading ? 'Creating Account...' : 'Verify & Create Account'}
                </Button>
              </>
            )}
            
            {currentStep === 2 && (
              <Button 
                onClick={resetCreateUserDialog}
                variant="contained"
                sx={{ backgroundColor: '#4CAF50', '&:hover': { backgroundColor: '#45a049' } }}
              >
                Done
              </Button>
            )}
          </DialogActions>
        </Dialog>

        {/* Profile Update Confirmation Dialog */}
        <Dialog open={confirmDialog} onClose={() => setConfirmDialog(false)}>
          <DialogTitle>Confirm Profile Update</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to update your profile information?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setConfirmDialog(false)}>Cancel</Button>
            <Button 
              onClick={confirmProfileUpdate} 
              variant="contained"
              sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d54d1f' } }}
            >
              Confirm Update
            </Button>
          </DialogActions>
        </Dialog>

        {/* Change Password Confirmation Dialog */}
        <Dialog open={changePasswordConfirmDialog} onClose={() => setChangePasswordConfirmDialog(false)}>
          <DialogTitle>Change Password</DialogTitle>
          <DialogContent>
            <Typography>
              Do you want to change your password? We will send a verification code to your email address: <strong>{user?.email}</strong>
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setChangePasswordConfirmDialog(false)}>No</Button>
            <Button 
              onClick={handleConfirmChangePassword}
              variant="contained"
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : null}
              sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d54d1f' } }}
            >
              {loading ? 'Sending...' : 'Yes, Send OTP'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Change Password Dialog */}
        <Dialog open={changePasswordDialog} onClose={resetChangePasswordDialog} maxWidth="sm" fullWidth>
          <DialogTitle>Change Password</DialogTitle>
          <DialogContent>
            {passwordStep === 0 && (
              <Box sx={{ textAlign: 'center', mt: 2 }}>
                <Typography variant="body2" sx={{ mb: 3 }}>
                  Enter the 4-digit OTP sent to {user?.email}
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mb: 2 }}>
                  {passwordData.otp.map((digit, index) => (
                    <TextField
                      key={index}
                      value={digit}
                      onChange={(e) => handlePasswordOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handlePasswordOtpBackspace(index, e)}
                      id={`pwd-otp-${index}`}
                      slotProps={{
                        htmlInput: {
                          maxLength: 1,
                          style: { 
                            textAlign: 'center', 
                            fontSize: '1.5rem', 
                            fontWeight: 'bold',
                            width: '50px',
                            height: '50px'
                          }
                        }
                      }}
                      sx={{
                        width: '60px',
                        '& .MuiOutlinedInput-root': {
                          '& fieldset': {
                            borderColor: '#E85D2E',
                            borderWidth: '2px'
                          },
                          '&:hover fieldset': {
                            borderColor: '#d54d1f'
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#E85D2E'
                          }
                        }
                      }}
                    />
                  ))}
                </Box>
              </Box>
            )}
            
            {passwordStep === 1 && (
              <Box sx={{ mt: 2 }}>
                <TextField
                  fullWidth
                  label="New Password"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  sx={{ mb: 2 }}
                  helperText="Password must be at least 6 characters long"
                />
                <TextField
                  fullWidth
                  label="Confirm New Password"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  error={passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword}
                  helperText={passwordData.confirmPassword && passwordData.newPassword !== passwordData.confirmPassword ? "Passwords don't match" : ""}
                />
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={resetChangePasswordDialog}>
              Cancel
            </Button>
            {passwordStep === 0 && (
              <Button 
                onClick={handleVerifyPasswordOTP}
                variant="contained"
                disabled={passwordData.otp.join('').length !== 4 || loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
                sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d54d1f' } }}
              >
                {loading ? 'Verifying...' : 'Verify OTP'}
              </Button>
            )}
            {passwordStep === 1 && (
              <Button 
                onClick={handleChangePassword}
                variant="contained"
                disabled={!passwordData.newPassword || !passwordData.confirmPassword || passwordData.newPassword !== passwordData.confirmPassword || loading}
                startIcon={loading ? <CircularProgress size={20} /> : null}
                sx={{ backgroundColor: '#4CAF50', '&:hover': { backgroundColor: '#45a049' } }}
              >
                {loading ? 'Changing...' : 'Change Password'}
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
};

export default Profile;