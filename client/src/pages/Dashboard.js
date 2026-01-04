// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   Card,
//   CardContent,
//   Grid,
//   Paper,
//   CircularProgress,
//   Chip,
//   Divider,
//   Button,
//   Dialog,
//   DialogTitle,
//   DialogContent,
//   DialogActions,
//   FormControl,
//   InputLabel,
//   Select,
//   MenuItem,
//   TextField,
// } from '@mui/material';
// import {
//   TrendingUp,
//   Person,
//   Business,
//   Inventory,
//   CalendarToday,
// } from '@mui/icons-material';
// import { toast } from 'react-toastify';
// import DashboardLayout from '../layouts/DashboardLayout';
// import { useAuth } from '../contexts/AuthContext';
// import { apiRequest } from '../config/api';

// // Import logo
// import logo from '../assets/logo.png';

// const Dashboard = () => {
//   const { user } = useAuth();
//   const [loading, setLoading] = useState(true);
//   const [analytics, setAnalytics] = useState(null);
//   const [customDateOpen, setCustomDateOpen] = useState(false);
//   const [dateType, setDateType] = useState('year'); // 'year', 'month', 'date'
//   const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
//   const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
//   const [selectedDate, setSelectedDate] = useState(new Date().getDate());
//   const [isCustomDate, setIsCustomDate] = useState(false);
//   const [customPeriodLabel, setCustomPeriodLabel] = useState('');
//   const [currentDateType, setCurrentDateType] = useState(''); // Track current date type from server

//   // Check if user is admin
//   const isAdmin = user?.role?.toLowerCase() === 'admin';

//   useEffect(() => {
//     if (isAdmin) {
//       fetchAnalytics();
//     }
//   }, [isAdmin]);

//   const fetchAnalytics = async (customParams = null) => {
//     try {
//       setLoading(true);
//       let url = '/dashboard/analytics';
      
//       if (customParams) {
//         const params = new URLSearchParams(customParams);
//         url += `?${params.toString()}`;
//       }
      
//       const response = await apiRequest(url, {
//         method: 'GET'
//       });

//       if (response.success) {
//         setAnalytics(response.data);
//         if (response.data.isCustom) {
//           setCurrentDateType(response.data.dateType || dateType);
//         }
//       } else {
//         toast.error('Failed to fetch analytics');
//       }
//     } catch (error) {
//       console.error('Error fetching analytics:', error);
//       toast.error('Failed to fetch analytics');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleCustomDateSubmit = () => {
//     const params = {};
//     let label = '';
    
//     if (dateType === 'year') {
//       params.year = selectedYear;
//       label = `Year ${selectedYear}`;
//     } else if (dateType === 'month') {
//       params.year = selectedYear;
//       params.month = selectedMonth;
//       const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
//         'July', 'August', 'September', 'October', 'November', 'December'];
//       label = `${monthNames[selectedMonth - 1]} ${selectedYear}`;
//     } else if (dateType === 'date') {
//       params.year = selectedYear;
//       params.month = selectedMonth;
//       params.date = selectedDate;
//       const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
//         'July', 'August', 'September', 'October', 'November', 'December'];
//       label = `${monthNames[selectedMonth - 1]} ${selectedDate}, ${selectedYear}`;
//     }
    
//     setCustomPeriodLabel(label);
//     setIsCustomDate(true);
//     fetchAnalytics(params);
//     setCustomDateOpen(false);
//   };

//   const handleResetToDefault = () => {
//     setIsCustomDate(false);
//     setCustomPeriodLabel('');
//     setCurrentDateType('');
//     fetchAnalytics();
//   };

//   const years = [];
//   const currentYear = new Date().getFullYear();
//   for (let year = currentYear - 5; year <= currentYear + 1; year++) {
//     years.push(year);
//   }

//   const months = [
//     { value: 1, label: 'January' },
//     { value: 2, label: 'February' },
//     { value: 3, label: 'March' },
//     { value: 4, label: 'April' },
//     { value: 5, label: 'May' },
//     { value: 6, label: 'June' },
//     { value: 7, label: 'July' },
//     { value: 8, label: 'August' },
//     { value: 9, label: 'September' },
//     { value: 10, label: 'October' },
//     { value: 11, label: 'November' },
//     { value: 12, label: 'December' },
//   ];

//   const getDaysInMonth = (year, month) => {
//     return new Date(year, month, 0).getDate();
//   };

//   const StatCard = ({ title, value, subtitle, icon, color, period }) => (
//     <Card sx={{ 
//       borderRadius: '12px', 
//       boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
//       transition: 'transform 0.2s',
//       height: '180px',
//       width: '280px',
//       display: 'flex',
//       flexDirection: 'column',
//       '&:hover': {
//         transform: 'translateY(-2px)'
//       }
//     }}>
//       <CardContent sx={{ 
//         padding: '16px', 
//         flex: 1,
//         display: 'flex',
//         flexDirection: 'column',
//         justifyContent: 'space-between'
//       }}>
//         <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
//           <Box sx={{ 
//             backgroundColor: color, 
//             borderRadius: '8px', 
//             padding: '6px', 
//             mr: 1.5,
//             display: 'flex',
//             alignItems: 'center',
//             justifyContent: 'center',
//             minWidth: '32px',
//             height: '32px'
//           }}>
//             {icon}
//           </Box>
//           <Box sx={{ flex: 1, minWidth: 0 }}>
//             <Typography 
//               variant="body2" 
//               color="textSecondary" 
//               sx={{ 
//                 fontSize: '0.75rem',
//                 fontWeight: 500,
//                 overflow: 'hidden',
//                 textOverflow: 'ellipsis',
//                 whiteSpace: 'nowrap'
//               }}
//             >
//               {title}
//             </Typography>
//             {period && (
//               <Chip 
//                 label={period} 
//                 size="small" 
//                 sx={{ 
//                   fontSize: '0.65rem',
//                   height: '16px',
//                   backgroundColor: 'rgba(232, 93, 46, 0.1)',
//                   color: '#E85D2E',
//                   mt: 0.5
//                 }} 
//               />
//             )}
//           </Box>
//         </Box>
        
//         <Box>
//           <Typography 
//             variant="h5" 
//             sx={{ 
//               fontWeight: 'bold', 
//               color: '#333', 
//               mb: 0.5,
//               fontSize: '1.25rem',
//               overflow: 'hidden',
//               textOverflow: 'ellipsis',
//               whiteSpace: 'nowrap'
//             }}
//           >
//             {value}
//           </Typography>
          
//           {subtitle && (
//             <Typography 
//               variant="body2" 
//               color="textSecondary" 
//               sx={{ 
//                 fontSize: '0.7rem',
//                 overflow: 'hidden',
//                 textOverflow: 'ellipsis',
//                 whiteSpace: 'nowrap'
//               }}
//             >
//               {subtitle}
//             </Typography>
//           )}
//         </Box>
//       </CardContent>
//     </Card>
//   );

//   if (!isAdmin) {
//     return (
//       <DashboardLayout>
//         <Box sx={{ padding: '20px', textAlign: 'center' }}>
//           <Typography variant="h5" color="error">
//             Access Denied. Admin privileges required.
//           </Typography>
//         </Box>
//       </DashboardLayout>
//     );
//   }

//   return (
//     <DashboardLayout>
//       <Box sx={{ padding: { xs: '10px', sm: '15px', md: '20px' } }}>
//         {/* Header */}
//         {/*<Paper sx={{ padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>*/}
//           <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 2 }}>
//             <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
//               {/* <img src={logo} alt="EverOn Energies" style={{ height: '40px' }} /> */}
//               <Typography variant="h5" sx={{ 
//                 fontWeight: 'bold', 
//                 color: '#E85D2E',
//                 fontSize: { xs: '1.25rem', sm: '1.5rem' }
//               }}>
//                 Analytics Dashboard
//               </Typography>
//             </Box>
            
//             <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 }, alignItems: 'center', flexWrap: 'wrap' }}>
//               {isCustomDate && (
//                 <Chip 
//                   label={`Custom: ${customPeriodLabel}`}
//                   color="primary"
//                   onDelete={handleResetToDefault}
//                   sx={{ backgroundColor: '#E85D2E', color: 'white' }}
//                 />
//               )}
//               <Button
//                 variant="outlined"
//                 startIcon={<CalendarToday />}
//                 onClick={() => setCustomDateOpen(true)}
//                 sx={{ 
//                   borderColor: '#E85D2E', 
//                   color: '#E85D2E',
//                   fontSize: { xs: '0.75rem', sm: '0.875rem' },
//                   padding: { xs: '6px 12px', sm: '8px 16px' },
//                   '&:hover': {
//                     borderColor: '#E85D2E',
//                     backgroundColor: 'rgba(232, 93, 46, 0.1)'
//                   }
//                 }}
//               >
//                 Custom Date
//               </Button>
//             </Box>
//           </Box>
//         {/*</Paper>*/}

//         {/* Custom Date Dialog */}
//         <Dialog open={customDateOpen} onClose={() => setCustomDateOpen(false)} maxWidth="sm" fullWidth>
//           <DialogTitle>Select Custom Date Range</DialogTitle>
//           <DialogContent>
//             <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
//               <FormControl fullWidth>
//                 <InputLabel>Date Type</InputLabel>
//                 <Select
//                   value={dateType}
//                   label="Date Type"
//                   onChange={(e) => setDateType(e.target.value)}
//                 >
//                   <MenuItem value="year">Year Only</MenuItem>
//                   <MenuItem value="month">Year + Month</MenuItem>
//                   <MenuItem value="date">Year + Month + Date</MenuItem>
//                 </Select>
//               </FormControl>

//               <FormControl fullWidth>
//                 <InputLabel>Year</InputLabel>
//                 <Select
//                   value={selectedYear}
//                   label="Year"
//                   onChange={(e) => setSelectedYear(e.target.value)}
//                 >
//                   {years.map((year) => (
//                     <MenuItem key={year} value={year}>
//                       {year}
//                     </MenuItem>
//                   ))}
//                 </Select>
//               </FormControl>

//               {(dateType === 'month' || dateType === 'date') && (
//                 <FormControl fullWidth>
//                   <InputLabel>Month</InputLabel>
//                   <Select
//                     value={selectedMonth}
//                     label="Month"
//                     onChange={(e) => setSelectedMonth(e.target.value)}
//                   >
//                     {months.map((month) => (
//                       <MenuItem key={month.value} value={month.value}>
//                         {month.label}
//                       </MenuItem>
//                     ))}
//                   </Select>
//                 </FormControl>
//               )}

//               {dateType === 'date' && (
//                 <FormControl fullWidth>
//                   <InputLabel>Date</InputLabel>
//                   <Select
//                     value={selectedDate}
//                     label="Date"
//                     onChange={(e) => setSelectedDate(e.target.value)}
//                   >
//                     {Array.from({ length: getDaysInMonth(selectedYear, selectedMonth) }, (_, i) => i + 1).map((date) => (
//                       <MenuItem key={date} value={date}>
//                         {date}
//                       </MenuItem>
//                     ))}
//                   </Select>
//                 </FormControl>
//               )}
//             </Box>
//           </DialogContent>
//           <DialogActions>
//             <Button onClick={() => setCustomDateOpen(false)}>Cancel</Button>
//             <Button 
//               onClick={handleCustomDateSubmit} 
//               variant="contained"
//               sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d14d26' } }}
//             >
//               Apply
//             </Button>
//           </DialogActions>
//         </Dialog>

//         {loading ? (
//           <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
//             <CircularProgress size={60} />
//           </Box>
//         ) : analytics ? (
//           <Box>
//             {/* Show different sections based on whether it's custom date or default */}
//             {!isCustomDate ? (
//               <>
//                 {/* Today's Analytics */}
//                 <Typography variant="h6" sx={{ 
//                   fontWeight: 'bold', 
//                   color: '#E85D2E', 
//                   mb: 3,
//                   fontSize: { xs: '1rem', sm: '1.25rem' }
//                 }}>
//                   📅 Today's Performance
//                 </Typography>
//                 <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 4, justifyContent: 'center' }}>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Total Orders"
//                       value={analytics.today.totalOrders}
//                       icon={<TrendingUp sx={{ color: 'white' }} />}
//                       color="#FF9800"
//                       period="Today"
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Ordered Dealer"
//                       value={analytics.today.mostOrderedDealer?.full_name || 'No orders'}
//                       subtitle={analytics.today.mostOrderedDealer ? `${analytics.today.mostOrderedDealer.order_count} orders` : ''}
//                       icon={<Person sx={{ color: 'white' }} />}
//                       color="#42A5F5"
//                       period="Today"
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Manufacturer"
//                       value={analytics.today.mostSellingManufacturer?.manufacturer || 'No sales'}
//                       subtitle={analytics.today.mostSellingManufacturer ? `${analytics.today.mostSellingManufacturer.total_quantity} units` : ''}
//                       icon={<Business sx={{ color: 'white' }} />}
//                       color="#CE93D8"
//                       period="Today"
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Product"
//                       value={analytics.today.mostSellingProduct?.name || 'No sales'}
//                       subtitle={analytics.today.mostSellingProduct ? `${analytics.today.mostSellingProduct.total_quantity} units` : ''}
//                       icon={<Inventory sx={{ color: 'white' }} />}
//                       color="#EF5350"
//                       period="Today"
//                     />
//                   </Grid>
//                 </Grid>

//                 <Divider sx={{ my: 4 }} />

//                 {/* This Month's Analytics */}
//                 <Typography variant="h6" sx={{ 
//                   fontWeight: 'bold', 
//                   color: '#E85D2E', 
//                   mb: 3,
//                   fontSize: { xs: '1rem', sm: '1.25rem' }
//                 }}>
//                   📊 {analytics.month.period} Performance
//                 </Typography>
//                 <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 4, justifyContent: 'center' }}>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Total Orders"
//                       value={analytics.month.totalOrders}
//                       icon={<TrendingUp sx={{ color: 'white' }} />}
//                       color="#4CAF50"
//                       period={analytics.month.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Ordered Dealer"
//                       value={analytics.month.mostOrderedDealer?.full_name || 'No orders'}
//                       subtitle={analytics.month.mostOrderedDealer ? `${analytics.month.mostOrderedDealer.order_count} orders` : ''}
//                       icon={<Person sx={{ color: 'white' }} />}
//                       color="#42A5F5"
//                       period={analytics.month.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Manufacturer"
//                       value={analytics.month.mostSellingManufacturer?.manufacturer || 'No sales'}
//                       subtitle={analytics.month.mostSellingManufacturer ? `${analytics.month.mostSellingManufacturer.total_quantity} units` : ''}
//                       icon={<Business sx={{ color: 'white' }} />}
//                       color="#CE93D8"
//                       period={analytics.month.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Product"
//                       value={analytics.month.mostSellingProduct?.name || 'No sales'}
//                       subtitle={analytics.month.mostSellingProduct ? `${analytics.month.mostSellingProduct.total_quantity} units` : ''}
//                       icon={<Inventory sx={{ color: 'white' }} />}
//                       color="#EF5350"
//                       period={analytics.month.period}
//                     />
//                   </Grid>
//                 </Grid>

//                 <Divider sx={{ my: 4 }} />

//                 {/* This Year's Analytics */}
//                 <Typography variant="h6" sx={{ 
//                   fontWeight: 'bold', 
//                   color: '#E85D2E', 
//                   mb: 3,
//                   fontSize: { xs: '1rem', sm: '1.25rem' }
//                 }}>
//                   📈 {analytics.year.period} Performance
//                 </Typography>
//                 <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ justifyContent: 'center' }}>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Total Orders"
//                       value={analytics.year.totalOrders}
//                       icon={<TrendingUp sx={{ color: 'white' }} />}
//                       color="#9C27B0"
//                       period={analytics.year.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Ordered Dealer"
//                       value={analytics.year.mostOrderedDealer?.full_name || 'No orders'}
//                       subtitle={analytics.year.mostOrderedDealer ? `${analytics.year.mostOrderedDealer.order_count} orders` : ''}
//                       icon={<Person sx={{ color: 'white' }} />}
//                       color="#42A5F5"
//                       period={analytics.year.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Manufacturer"
//                       value={analytics.year.mostSellingManufacturer?.manufacturer || 'No sales'}
//                       subtitle={analytics.year.mostSellingManufacturer ? `${analytics.year.mostSellingManufacturer.total_quantity} units` : ''}
//                       icon={<Business sx={{ color: 'white' }} />}
//                       color="#CE93D8"
//                       period={analytics.year.period}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Product"
//                       value={analytics.year.mostSellingProduct?.name || 'No sales'}
//                       subtitle={analytics.year.mostSellingProduct ? `${analytics.year.mostSellingProduct.total_quantity} units` : ''}
//                       icon={<Inventory sx={{ color: 'white' }} />}
//                       color="#EF5350"
//                       period={analytics.year.period}
//                     />
//                   </Grid>
//                 </Grid>
//               </>
//             ) : (
//               <>
//                 {/* Custom Date Analytics - Show only relevant section */}
//                 <Typography variant="h6" sx={{ 
//                   fontWeight: 'bold', 
//                   color: '#E85D2E', 
//                   mb: 3,
//                   fontSize: { xs: '1rem', sm: '1.25rem' }
//                 }}>
//                   📅 {customPeriodLabel} Performance
//                 </Typography>
//                 <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ justifyContent: 'center' }}>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Total Orders"
//                       value={
//                         currentDateType === 'date' ? analytics.today.totalOrders :
//                         currentDateType === 'month' ? analytics.month.totalOrders :
//                         analytics.year.totalOrders
//                       }
//                       icon={<TrendingUp sx={{ color: 'white' }} />}
//                       color="#FF9800"
//                       period={customPeriodLabel}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Ordered Dealer"
//                       value={
//                         currentDateType === 'date' ? (analytics.today.mostOrderedDealer?.full_name || 'No orders') :
//                         currentDateType === 'month' ? (analytics.month.mostOrderedDealer?.full_name || 'No orders') :
//                         (analytics.year.mostOrderedDealer?.full_name || 'No orders')
//                       }
//                       subtitle={
//                         currentDateType === 'date' ? (analytics.today.mostOrderedDealer ? `${analytics.today.mostOrderedDealer.order_count} orders` : '') :
//                         currentDateType === 'month' ? (analytics.month.mostOrderedDealer ? `${analytics.month.mostOrderedDealer.order_count} orders` : '') :
//                         (analytics.year.mostOrderedDealer ? `${analytics.year.mostOrderedDealer.order_count} orders` : '')
//                       }
//                       icon={<Person sx={{ color: 'white' }} />}
//                       color="#42A5F5"
//                       period={customPeriodLabel}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Manufacturer"
//                       value={
//                         currentDateType === 'date' ? (analytics.today.mostSellingManufacturer?.manufacturer || 'No sales') :
//                         currentDateType === 'month' ? (analytics.month.mostSellingManufacturer?.manufacturer || 'No sales') :
//                         (analytics.year.mostSellingManufacturer?.manufacturer || 'No sales')
//                       }
//                       subtitle={
//                         currentDateType === 'date' ? (analytics.today.mostSellingManufacturer ? `${analytics.today.mostSellingManufacturer.total_quantity} units` : '') :
//                         currentDateType === 'month' ? (analytics.month.mostSellingManufacturer ? `${analytics.month.mostSellingManufacturer.total_quantity} units` : '') :
//                         (analytics.year.mostSellingManufacturer ? `${analytics.year.mostSellingManufacturer.total_quantity} units` : '')
//                       }
//                       icon={<Business sx={{ color: 'white' }} />}
//                       color="#CE93D8"
//                       period={customPeriodLabel}
//                     />
//                   </Grid>
//                   <Grid item xs={12} sm={6} lg={3}>
//                     <StatCard
//                       title="Most Selling Product"
//                       value={
//                         currentDateType === 'date' ? (analytics.today.mostSellingProduct?.name || 'No sales') :
//                         currentDateType === 'month' ? (analytics.month.mostSellingProduct?.name || 'No sales') :
//                         (analytics.year.mostSellingProduct?.name || 'No sales')
//                       }
//                       subtitle={
//                         currentDateType === 'date' ? (analytics.today.mostSellingProduct ? `${analytics.today.mostSellingProduct.total_quantity} units` : '') :
//                         currentDateType === 'month' ? (analytics.month.mostSellingProduct ? `${analytics.month.mostSellingProduct.total_quantity} units` : '') :
//                         (analytics.year.mostSellingProduct ? `${analytics.year.mostSellingProduct.total_quantity} units` : '')
//                       }
//                       icon={<Inventory sx={{ color: 'white' }} />}
//                       color="#EF5350"
//                       period={customPeriodLabel}
//                     />
//                   </Grid>
//                 </Grid>
//               </>
//             )}
//           </Box>
//         ) : (
//           <Box sx={{ textAlign: 'center', py: 8 }}>
//             <Typography variant="h6" color="textSecondary">
//               No analytics data available
//             </Typography>
//           </Box>
//         )}
//       </Box>
//     </DashboardLayout>
//   );
// };

// export default Dashboard;






import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Paper,
  CircularProgress,
  Chip,
  Divider,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
} from '@mui/material';
import {
  TrendingUp,
  Person,
  Business,
  Inventory,
  CalendarToday,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../contexts/AuthContext';
import { apiRequest } from '../config/api';

// Import logo
import logo from '../assets/logo.png';

const Dashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState(null);
  const [customDateOpen, setCustomDateOpen] = useState(false);
  const [dateType, setDateType] = useState('year'); // 'year', 'month', 'date'
  
  // Initialize with IST date
  const getISTDate = () => {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // IST is UTC+5:30
    return new Date(now.getTime() + istOffset);
  };
  
  const istDate = getISTDate();
  const [selectedYear, setSelectedYear] = useState(istDate.getUTCFullYear());
  const [selectedMonth, setSelectedMonth] = useState(istDate.getUTCMonth() + 1);
  const [selectedDate, setSelectedDate] = useState(istDate.getUTCDate());
  const [isCustomDate, setIsCustomDate] = useState(false);
  const [customPeriodLabel, setCustomPeriodLabel] = useState('');
  const [currentDateType, setCurrentDateType] = useState(''); // Track current date type from server

  // Check if user is admin
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  useEffect(() => {
    if (isAdmin) {
      fetchAnalytics();
    }
  }, [isAdmin]);

  const fetchAnalytics = async (customParams = null) => {
    try {
      setLoading(true);
      let url = '/dashboard/analytics';
      
      if (customParams) {
        const params = new URLSearchParams(customParams);
        url += `?${params.toString()}`;
      }
      
      const response = await apiRequest(url, {
        method: 'GET'
      });

      if (response.success) {
        setAnalytics(response.data);
        if (response.data.isCustom) {
          setCurrentDateType(response.data.dateType || dateType);
        }
      } else {
        toast.error('Failed to fetch analytics');
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error('Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDateSubmit = () => {
    const params = {};
    let label = '';
    
    if (dateType === 'year') {
      params.year = selectedYear;
      label = `Year ${selectedYear}`;
    } else if (dateType === 'month') {
      params.year = selectedYear;
      params.month = selectedMonth;
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
      label = `${monthNames[selectedMonth - 1]} ${selectedYear}`;
    } else if (dateType === 'date') {
      params.year = selectedYear;
      params.month = selectedMonth;
      params.date = selectedDate;
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
      label = `${monthNames[selectedMonth - 1]} ${selectedDate}, ${selectedYear}`;
    }
    
    setCustomPeriodLabel(label);
    setIsCustomDate(true);
    fetchAnalytics(params);
    setCustomDateOpen(false);
  };

  const handleResetToDefault = () => {
    setIsCustomDate(false);
    setCustomPeriodLabel('');
    setCurrentDateType('');
    fetchAnalytics();
  };

  const years = [];
  const currentYear = new Date().getFullYear();
  for (let year = currentYear - 5; year <= currentYear + 1; year++) {
    years.push(year);
  }

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const getDaysInMonth = (year, month) => {
    return new Date(year, month, 0).getDate();
  };

  const StatCard = ({ title, value, subtitle, icon, color, period }) => (
    <Card sx={{ 
      borderRadius: '12px', 
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      transition: 'transform 0.2s',
      height: '150px',
      width: '240px',
      display: 'flex',
      flexDirection: 'column',
      '&:hover': {
        transform: 'translateY(-2px)'
      }
    }}>
      <CardContent sx={{ 
        padding: '16px', 
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Box sx={{ 
            backgroundColor: color, 
            borderRadius: '8px', 
            padding: '6px', 
            mr: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: '32px',
            height: '32px'
          }}>
            {icon}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography 
              variant="body2" 
              color="textSecondary" 
              sx={{ 
                fontSize: '0.75rem',
                fontWeight: 500,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {title}
            </Typography>
            {period && (
              <Chip 
                label={period} 
                size="small" 
                sx={{ 
                  fontSize: '0.65rem',
                  height: '16px',
                  backgroundColor: 'rgba(232, 93, 46, 0.1)',
                  color: '#E85D2E',
                  mt: 0.5
                }} 
              />
            )}
          </Box>
        </Box>
        
        <Box>
          <Typography 
            variant="h5" 
            sx={{ 
              fontWeight: 'bold', 
              color: '#333', 
              mb: 0.5,
              fontSize: '1.25rem',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {value}
          </Typography>
          
          {subtitle && (
            <Typography 
              variant="body2" 
              color="textSecondary" 
              sx={{ 
                fontSize: '0.7rem',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );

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
      <Box sx={{ padding: { xs: '10px', sm: '15px', md: '20px' } }}>
        {/* Header */}
        {/*<Paper sx={{ padding: '20px', marginBottom: '20px', borderRadius: '8px' }}>*/}
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              {/* <img src={logo} alt="EverOn Energies" style={{ height: '40px' }} /> */}
              <Typography variant="h5" sx={{ 
                fontWeight: 'bold', 
                color: '#E85D2E',
                fontSize: { xs: '1.25rem', sm: '1.5rem' }
              }}>
                Analytics Dashboard
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 }, alignItems: 'center', flexWrap: 'wrap' }}>
              {isCustomDate && (
                <Chip 
                  label={`Custom: ${customPeriodLabel}`}
                  color="primary"
                  onDelete={handleResetToDefault}
                  sx={{ backgroundColor: '#E85D2E', color: 'white' }}
                />
              )}
              <Button
                variant="outlined"
                startIcon={<CalendarToday />}
                onClick={() => setCustomDateOpen(true)}
                sx={{ 
                  borderColor: '#E85D2E', 
                  color: '#E85D2E',
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  padding: { xs: '6px 12px', sm: '8px 16px' },
                  '&:hover': {
                    borderColor: '#E85D2E',
                    backgroundColor: 'rgba(232, 93, 46, 0.1)'
                  }
                }}
              >
                Custom Date
              </Button>
            </Box>
          </Box>
        {/*</Paper>*/}

        {/* Custom Date Dialog */}
        <Dialog open={customDateOpen} onClose={() => setCustomDateOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Select Custom Date Range</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, pt: 2 }}>
              <FormControl fullWidth>
                <InputLabel>Date Type</InputLabel>
                <Select
                  value={dateType}
                  label="Date Type"
                  onChange={(e) => setDateType(e.target.value)}
                >
                  <MenuItem value="year">Year Only</MenuItem>
                  <MenuItem value="month">Year + Month</MenuItem>
                  <MenuItem value="date">Year + Month + Date</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Year</InputLabel>
                <Select
                  value={selectedYear}
                  label="Year"
                  onChange={(e) => setSelectedYear(e.target.value)}
                >
                  {years.map((year) => (
                    <MenuItem key={year} value={year}>
                      {year}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {(dateType === 'month' || dateType === 'date') && (
                <FormControl fullWidth>
                  <InputLabel>Month</InputLabel>
                  <Select
                    value={selectedMonth}
                    label="Month"
                    onChange={(e) => setSelectedMonth(e.target.value)}
                  >
                    {months.map((month) => (
                      <MenuItem key={month.value} value={month.value}>
                        {month.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              {dateType === 'date' && (
                <FormControl fullWidth>
                  <InputLabel>Date</InputLabel>
                  <Select
                    value={selectedDate}
                    label="Date"
                    onChange={(e) => setSelectedDate(e.target.value)}
                  >
                    {Array.from({ length: getDaysInMonth(selectedYear, selectedMonth) }, (_, i) => i + 1).map((date) => (
                      <MenuItem key={date} value={date}>
                        {date}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCustomDateOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleCustomDateSubmit} 
              variant="contained"
              sx={{ backgroundColor: '#E85D2E', '&:hover': { backgroundColor: '#d14d26' } }}
            >
              Apply
            </Button>
          </DialogActions>
        </Dialog>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress size={60} />
          </Box>
        ) : analytics ? (
          <Box>
            {/* Show different sections based on whether it's custom date or default */}
            {!isCustomDate ? (
              <>
                {/* Today's Analytics */}
                <Typography variant="h6" sx={{ 
                  fontWeight: 'bold', 
                  color: '#E85D2E', 
                  mb: 3,
                  fontSize: { xs: '1rem', sm: '1.25rem' }
                }}>
                  📅 Today's Performance
                </Typography>
                <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 4, justifyContent: 'center' }}>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Total Orders"
                      value={analytics.today.totalOrders}
                      icon={<TrendingUp sx={{ color: 'white' }} />}
                      color="#FF9800"
                      period="Today"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Ordered Dealer"
                      value={analytics.today.mostOrderedDealer?.full_name || 'No orders'}
                      subtitle={analytics.today.mostOrderedDealer ? `${analytics.today.mostOrderedDealer.order_count} orders` : ''}
                      icon={<Person sx={{ color: 'white' }} />}
                      color="#42A5F5"
                      period="Today"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Manufacturer"
                      value={analytics.today.mostSellingManufacturer?.manufacturer || 'No sales'}
                      subtitle={analytics.today.mostSellingManufacturer ? `${analytics.today.mostSellingManufacturer.total_quantity} units` : ''}
                      icon={<Business sx={{ color: 'white' }} />}
                      color="#CE93D8"
                      period="Today"
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Product"
                      value={analytics.today.mostSellingProduct?.name || 'No sales'}
                      subtitle={analytics.today.mostSellingProduct ? `${analytics.today.mostSellingProduct.total_quantity} units` : ''}
                      icon={<Inventory sx={{ color: 'white' }} />}
                      color="#EF5350"
                      period="Today"
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 4 }} />

                {/* This Month's Analytics */}
                <Typography variant="h6" sx={{ 
                  fontWeight: 'bold', 
                  color: '#E85D2E', 
                  mb: 3,
                  fontSize: { xs: '1rem', sm: '1.25rem' }
                }}>
                  📊 {analytics.month.period} Performance
                </Typography>
                <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: 4, justifyContent: 'center' }}>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Total Orders"
                      value={analytics.month.totalOrders}
                      icon={<TrendingUp sx={{ color: 'white' }} />}
                      color="#4CAF50"
                      period={analytics.month.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Ordered Dealer"
                      value={analytics.month.mostOrderedDealer?.full_name || 'No orders'}
                      subtitle={analytics.month.mostOrderedDealer ? `${analytics.month.mostOrderedDealer.order_count} orders` : ''}
                      icon={<Person sx={{ color: 'white' }} />}
                      color="#42A5F5"
                      period={analytics.month.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Manufacturer"
                      value={analytics.month.mostSellingManufacturer?.manufacturer || 'No sales'}
                      subtitle={analytics.month.mostSellingManufacturer ? `${analytics.month.mostSellingManufacturer.total_quantity} units` : ''}
                      icon={<Business sx={{ color: 'white' }} />}
                      color="#CE93D8"
                      period={analytics.month.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Product"
                      value={analytics.month.mostSellingProduct?.name || 'No sales'}
                      subtitle={analytics.month.mostSellingProduct ? `${analytics.month.mostSellingProduct.total_quantity} units` : ''}
                      icon={<Inventory sx={{ color: 'white' }} />}
                      color="#EF5350"
                      period={analytics.month.period}
                    />
                  </Grid>
                </Grid>

                <Divider sx={{ my: 4 }} />

                {/* This Year's Analytics */}
                <Typography variant="h6" sx={{ 
                  fontWeight: 'bold', 
                  color: '#E85D2E', 
                  mb: 3,
                  fontSize: { xs: '1rem', sm: '1.25rem' }
                }}>
                  📈 {analytics.year.period} Performance
                </Typography>
                <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ justifyContent: 'center' }}>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Total Orders"
                      value={analytics.year.totalOrders}
                      icon={<TrendingUp sx={{ color: 'white' }} />}
                      color="#9C27B0"
                      period={analytics.year.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Ordered Dealer"
                      value={analytics.year.mostOrderedDealer?.full_name || 'No orders'}
                      subtitle={analytics.year.mostOrderedDealer ? `${analytics.year.mostOrderedDealer.order_count} orders` : ''}
                      icon={<Person sx={{ color: 'white' }} />}
                      color="#42A5F5"
                      period={analytics.year.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Manufacturer"
                      value={analytics.year.mostSellingManufacturer?.manufacturer || 'No sales'}
                      subtitle={analytics.year.mostSellingManufacturer ? `${analytics.year.mostSellingManufacturer.total_quantity} units` : ''}
                      icon={<Business sx={{ color: 'white' }} />}
                      color="#CE93D8"
                      period={analytics.year.period}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Product"
                      value={analytics.year.mostSellingProduct?.name || 'No sales'}
                      subtitle={analytics.year.mostSellingProduct ? `${analytics.year.mostSellingProduct.total_quantity} units` : ''}
                      icon={<Inventory sx={{ color: 'white' }} />}
                      color="#EF5350"
                      period={analytics.year.period}
                    />
                  </Grid>
                </Grid>
              </>
            ) : (
              <>
                {/* Custom Date Analytics - Show only relevant section */}
                <Typography variant="h6" sx={{ 
                  fontWeight: 'bold', 
                  color: '#E85D2E', 
                  mb: 3,
                  fontSize: { xs: '1rem', sm: '1.25rem' }
                }}>
                  📅 {customPeriodLabel} Performance
                </Typography>
                <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ justifyContent: 'center' }}>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Total Orders"
                      value={
                        currentDateType === 'date' ? analytics.today.totalOrders :
                        currentDateType === 'month' ? analytics.month.totalOrders :
                        analytics.year.totalOrders
                      }
                      icon={<TrendingUp sx={{ color: 'white' }} />}
                      color="#FF9800"
                      period={customPeriodLabel}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Ordered Dealer"
                      value={
                        currentDateType === 'date' ? (analytics.today.mostOrderedDealer?.full_name || 'No orders') :
                        currentDateType === 'month' ? (analytics.month.mostOrderedDealer?.full_name || 'No orders') :
                        (analytics.year.mostOrderedDealer?.full_name || 'No orders')
                      }
                      subtitle={
                        currentDateType === 'date' ? (analytics.today.mostOrderedDealer ? `${analytics.today.mostOrderedDealer.order_count} orders` : '') :
                        currentDateType === 'month' ? (analytics.month.mostOrderedDealer ? `${analytics.month.mostOrderedDealer.order_count} orders` : '') :
                        (analytics.year.mostOrderedDealer ? `${analytics.year.mostOrderedDealer.order_count} orders` : '')
                      }
                      icon={<Person sx={{ color: 'white' }} />}
                      color="#42A5F5"
                      period={customPeriodLabel}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Manufacturer"
                      value={
                        currentDateType === 'date' ? (analytics.today.mostSellingManufacturer?.manufacturer || 'No sales') :
                        currentDateType === 'month' ? (analytics.month.mostSellingManufacturer?.manufacturer || 'No sales') :
                        (analytics.year.mostSellingManufacturer?.manufacturer || 'No sales')
                      }
                      subtitle={
                        currentDateType === 'date' ? (analytics.today.mostSellingManufacturer ? `${analytics.today.mostSellingManufacturer.total_quantity} units` : '') :
                        currentDateType === 'month' ? (analytics.month.mostSellingManufacturer ? `${analytics.month.mostSellingManufacturer.total_quantity} units` : '') :
                        (analytics.year.mostSellingManufacturer ? `${analytics.year.mostSellingManufacturer.total_quantity} units` : '')
                      }
                      icon={<Business sx={{ color: 'white' }} />}
                      color="#CE93D8"
                      period={customPeriodLabel}
                    />
                  </Grid>
                  <Grid item xs={12} sm={6} lg={3}>
                    <StatCard
                      title="Most Selling Product"
                      value={
                        currentDateType === 'date' ? (analytics.today.mostSellingProduct?.name || 'No sales') :
                        currentDateType === 'month' ? (analytics.month.mostSellingProduct?.name || 'No sales') :
                        (analytics.year.mostSellingProduct?.name || 'No sales')
                      }
                      subtitle={
                        currentDateType === 'date' ? (analytics.today.mostSellingProduct ? `${analytics.today.mostSellingProduct.total_quantity} units` : '') :
                        currentDateType === 'month' ? (analytics.month.mostSellingProduct ? `${analytics.month.mostSellingProduct.total_quantity} units` : '') :
                        (analytics.year.mostSellingProduct ? `${analytics.year.mostSellingProduct.total_quantity} units` : '')
                      }
                      icon={<Inventory sx={{ color: 'white' }} />}
                      color="#EF5350"
                      period={customPeriodLabel}
                    />
                  </Grid>
                </Grid>
              </>
            )}
          </Box>
        ) : (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <Typography variant="h6" color="textSecondary">
              No analytics data available
            </Typography>
          </Box>
        )}
      </Box>
    </DashboardLayout>
  );
};

export default Dashboard;

