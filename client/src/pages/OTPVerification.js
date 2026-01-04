import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  Container,
  Paper,
  Button,
  Typography,
  TextField,
  CircularProgress,
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import AuthFooter from '../components/AuthFooter';

// Import images
import bgImage from '../assets/bg.png';
import logo from '../assets/logo.png';

const OTPVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { verifyOTP } = useAuth();
  const [otp, setOtp] = useState(['', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  
  // Get email from navigation state
  const email = location.state?.email || '';

  const handleOtpChange = (index, value) => {
    if (value.length <= 1 && /^[0-9]*$/.test(value)) {
      const newOtp = [...otp];
      newOtp[index] = value;
      setOtp(newOtp);

      // Move to next input automatically
      if (value !== '' && index < 3) {
        document.getElementById(`otp-${index + 1}`).focus();
      }
    }
  };

  const handleBackspace = (index, e) => {
    if (e.key === 'Backspace' && otp[index] === '' && index > 0) {
      document.getElementById(`otp-${index - 1}`).focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpValue = otp.join('');
    
    if (otpValue.length !== 4) {
      return;
    }

    if (!email) {
      navigate('/forgot-password');
      return;
    }

    setIsLoading(true);

    try {
      const result = await verifyOTP(email, otpValue);
      
      if (result.success) {
        // Navigate to change password page with email and OTP
        navigate('/change-password', { state: { email, otp: otpValue } });
      }
      // Error handling is done in AuthContext with toast
    } catch (error) {
      // Error handling is done in AuthContext with toast
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        backgroundImage: `url(${bgImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        paddingBottom: { xs: '60px', sm: '70px' }, // Space for footer
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          zIndex: 0,
        },
      }}
    >
      <Container maxWidth="xs" sx={{ position: 'relative', zIndex: 1 }}>
        <Paper
          elevation={3}
          sx={{
            padding: '40px 30px',
            borderRadius: '10px',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            textAlign: 'center',
          }}
        >
          <Box sx={{ mb: 3 }}>
            <img
              src={logo}
              alt="EverOn Energies"
              style={{ height: '80px', marginBottom: '20px' }}
            />
          </Box>

          <Typography variant="h5" sx={{ mb: 3, fontWeight: 'bold', color: '#333' }}>
            Verify OTP
          </Typography>

          <form onSubmit={handleSubmit}>
            <Box
              sx={{
                display: 'flex',
                gap: '12px',
                justifyContent: 'center',
                mb: 3,
              }}
            >
              {otp.map((digit, index) => (
                <TextField
                  key={index}
                  id={`otp-${index}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleBackspace(index, e)}
                  inputProps={{
                    maxLength: 1,
                    style: {
                      textAlign: 'center',
                      fontSize: '24px',
                      fontWeight: 'bold',
                      padding: '16px',
                    },
                  }}
                  variant="outlined"
                  sx={{
                    width: '60px',
                    height: '60px',
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                      padding: 0,
                    },
                  }}
                />
              ))}
            </Box>

            <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={isLoading || otp.join('').length !== 4}
                sx={{
                  backgroundColor: '#E85D2E',
                  color: 'white',
                  padding: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  '&:hover': {
                    backgroundColor: '#D64A1A',
                  },
                  '&:disabled': {
                    backgroundColor: '#ccc',
                  },
                }}
              >
                {isLoading ? (
                  <CircularProgress size={24} color="inherit" />
                ) : (
                  'Verify OTP'
                )}
              </Button>
              <Button
                type="button"
                fullWidth
                variant="outlined"
                disabled={isLoading}
                sx={{
                  color: '#E85D2E',
                  borderColor: '#E85D2E',
                  padding: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  borderRadius: '8px',
                  '&:hover': {
                    borderColor: '#D64A1A',
                    color: '#D64A1A',
                  },
                  '&:disabled': {
                    borderColor: '#ccc',
                    color: '#ccc',
                  },
                }}
                onClick={() => navigate('/login')}
              >
                Cancel
              </Button>
            </Box>
          </form>
        </Paper>
      </Container>
      <AuthFooter />
    </Box>
  );
};

export default OTPVerification;
