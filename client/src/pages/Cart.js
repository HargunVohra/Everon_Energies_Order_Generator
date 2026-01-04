// import React, { useState, useEffect } from 'react';
// import {
//   Box,
//   Typography,
//   Card,
//   CardContent,
//   CardMedia,
//   Button,
//   IconButton,
//   TextField,
//   Grid,
//   Paper,
//   Divider,
//   Chip,
//   CircularProgress,
// } from '@mui/material';
// import {
//   Add,
//   Remove,
//   Delete,
//   ShoppingCartOutlined,
//   ArrowBack,
// } from '@mui/icons-material';
// import { useNavigate } from 'react-router-dom';
// import { useCart } from '../contexts/CartContext';
// import { useAuth } from '../contexts/AuthContext';
// import DealerLayout from '../layouts/DealerLayout';
// import { apiRequest } from '../config/api';
// import { toast } from 'react-toastify';

// // Import images
// import logo from '../assets/logo.png';

// const Cart = () => {
//   const navigate = useNavigate();
//   const { user } = useAuth();
//   const { 
//     cartItems, 
//     removeFromCart, 
//     updateQuantity, 
//     clearCart, 
//     clearCartSilently,
//     getTotalItems, 
//     getTotalPriceWithDiscounts,
//     getTotalDiscountAmount,
//     getSubtotal,
//     calculateItemDiscount,
//     refreshStockInfo
//   } = useCart();
  
//   const [isPlacingOrder, setIsPlacingOrder] = useState(false);

//   // Refresh stock info when cart page loads (only once)
//   useEffect(() => {
//     if (cartItems.length > 0) {
//       refreshStockInfo();
//     }
//   }, []); // Empty dependency array - only run once on mount

//   const handleQuantityChange = (productId, newQuantity) => {
//     const quantity = parseInt(newQuantity);
//     if (quantity >= 1) {
//       const cartItem = cartItems.find(item => item.id === productId);
//       if (cartItem && cartItem.availableStock !== undefined && quantity > cartItem.availableStock) {
//         toast.error(`Only ${cartItem.availableStock} units available for ${cartItem.name}`);
//         return;
//       }
//       updateQuantity(productId, quantity);
//     }
//   };

//   const handleIncrement = (productId, currentQuantity) => {
//     const cartItem = cartItems.find(item => item.id === productId);
//     if (cartItem && cartItem.availableStock !== undefined && (currentQuantity + 1) > cartItem.availableStock) {
//       toast.error(`Only ${cartItem.availableStock} units available for ${cartItem.name}`);
//       return;
//     }
//     updateQuantity(productId, currentQuantity + 1);
//   };

//   const handleDecrement = (productId, currentQuantity) => {
//     if (currentQuantity > 1) {
//       updateQuantity(productId, currentQuantity - 1);
//     }
//   };

//   const formatPrice = (price) => {
//     return new Intl.NumberFormat('en-IN', {
//       style: 'currency',
//       currency: 'INR',
//     }).format(price);
//   };

//   const handlePlaceOrder = async () => {
//     setIsPlacingOrder(true);
    
//     try {
//       // Prepare order data
//       const orderData = {
//         items: cartItems.map(item => {
//           const discountInfo = calculateItemDiscount(item);
//           return {
//             productId: item.id,
//             productName: item.name,
//             category: item.category,
//             manufacturers: item.manufacturers,
//             capacity: item.capacity,
//             quantity: item.quantity,
//             unitPrice: typeof item.sellingPrice === 'number' ? item.sellingPrice : parseFloat(item.price.match(/[\d,]+/)[0].replace(/,/g, '')),
//             discountPercentage: discountInfo.discountPercentage,
//             discountAmount: discountInfo.discountAmount,
//             finalPrice: discountInfo.finalPrice,
//             baseTotal: discountInfo.baseTotal
//           };
//         }),
//         summary: {
//           subtotal: getSubtotal(),
//           totalDiscount: getTotalDiscountAmount(),
//           finalTotal: getTotalPriceWithDiscounts(),
//           totalItems: getTotalItems()
//         },
//         dealer: {
//           name: user?.fullName || user?.username,
//           email: user?.email,
//           username: user?.username
//         }
//       };

//       // console.log('🚀 Placing order with data:', orderData);

//       // Send order to backend
//       const response = await apiRequest('/orders/place', {
//         method: 'POST',
//         body: JSON.stringify(orderData),
//         headers: {
//           'Content-Type': 'application/json'
//         }
//       });

//       // console.log('📦 Order response:', response);

//       if (response.success) {
//         // console.log('✅ Order placed successfully, clearing cart...');
//         toast.success('Order placed successfully! You will receive a confirmation email shortly.');
//         clearCartSilently(false); // Don't show "Cart cleared" toast when order is placed
//         // console.log('🔄 Navigating to products page...');
//         navigate('/products');
//       } else {
//         console.error('❌ Order failed:', response);
//         toast.error(response.message || 'Failed to place order');
//       }
//     } catch (error) {
//       console.error('💥 Error placing order:', error);
//       toast.error('Failed to place order. Please try again.');
//     } finally {
//       setIsPlacingOrder(false);
//     }
//   };

//   if (cartItems.length === 0) {
//     return (
//       <DealerLayout>
//         <Box sx={{ padding: '20px' }}>
//           {/* Header */}
//           <Paper
//             sx={{
//               padding: '20px',
//               marginBottom: '20px',
//               borderRadius: '8px',
//             }}
//           >
//             <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
//               <img
//                 src={logo}
//                 alt="EverOn Energies"
//                 style={{ height: '40px' }}
//               />
//               <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
//                 Shopping Cart
//               </Typography>
//             </Box>
            
//             <Button
//               startIcon={<ArrowBack />}
//               onClick={() => navigate('/products')}
//               sx={{ color: '#E85D2E' }}
//             >
//               Back to Products
//             </Button>
//           </Paper>

//           {/* Empty Cart */}
//           <Paper
//             sx={{
//               padding: '60px 20px',
//               textAlign: 'center',
//               borderRadius: '8px',
//             }}
//           >
//             <ShoppingCartOutlined 
//               sx={{ 
//                 fontSize: 80, 
//                 color: '#ccc', 
//                 mb: 2 
//               }} 
//             />
//             <Typography variant="h6" sx={{ mb: 2, color: '#666' }}>
//               Your cart is empty
//             </Typography>
//             <Typography variant="body2" sx={{ mb: 3, color: '#999' }}>
//               Add some products to get started
//             </Typography>
//             <Button
//               variant="contained"
//               onClick={() => navigate('/products')}
//               sx={{
//                 backgroundColor: '#E85D2E',
//                 '&:hover': { backgroundColor: '#D64A1A' },
//               }}
//             >
//               Browse Products
//             </Button>
//           </Paper>
//         </Box>
//       </DealerLayout>
//     );
//   }

//   return (
//     <DealerLayout>
//       <Box sx={{ padding: { xs: '10px', sm: '20px' } }}>
//         {/* Header */}
//         <Paper
//           sx={{
//             padding: '20px',
//             marginBottom: '20px',
//             borderRadius: '8px',
//           }}
//         >
//           <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
//             <img
//               src={logo}
//               alt="EverOn Energies"
//               style={{ height: '40px' }}
//             />
//             <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
//               Shopping Cart ({getTotalItems()} items)
//             </Typography>
//           </Box>
          
//           <Box sx={{ display: 'flex', gap: 2 }}>
//             <Button
//               startIcon={<ArrowBack />}
//               onClick={() => navigate('/products')}
//               sx={{ color: '#E85D2E' }}
//             >
//               Back to Products
//             </Button>
//             <Button
//               startIcon={<Delete />}
//               onClick={clearCart}
//               sx={{ color: '#f44336' }}
//             >
//               Clear Cart
//             </Button>
//           </Box>
//         </Paper>

//         <Grid container spacing={{ xs: 2, sm: 3 }}>
//           {/* Cart Items */}
//           <Grid item xs={12} lg={8}>
//             <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
//               {cartItems.map((item) => (
//                 <Card key={item.id} sx={{ 
//                   display: 'flex', 
//                   flexDirection: { xs: 'column', sm: 'row' },
//                   padding: { xs: '12px', sm: '16px' }
//                 }}>
//                   {/* Product Image */}
//                   <CardMedia
//                     component="img"
//                     sx={{ 
//                       width: { xs: '100%', sm: 120 }, 
//                       height: { xs: 200, sm: 120 }, 
//                       objectFit: 'cover', 
//                       borderRadius: '8px',
//                       mb: { xs: 2, sm: 0 }
//                     }}
//                     image={item.imageUrl || '/placeholder-image.jpg'}
//                     alt={item.name}
//                   />
                  
//                   {/* Product Details */}
//                   <CardContent sx={{ 
//                     flex: 1, 
//                     padding: { xs: '0', sm: '0 16px' },
//                     '&:last-child': { pb: { xs: 2, sm: 0 } }
//                   }}>
//                     <Typography variant="h6" sx={{ 
//                       fontWeight: 'bold', 
//                       mb: 1,
//                       fontSize: { xs: '1rem', sm: '1.25rem' }
//                     }}>
//                       {item.name}
//                     </Typography>
                    
//                     <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
//                       Category: {item.category}
//                     </Typography>
                    
//                     {item.capacity && (
//                       <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
//                         Capacity: {item.capacity}
//                     </Typography>
//                     )}
                    
//                     {item.manufacturers && (
//                       <Box sx={{ mb: 2 }}>
//                         {item.manufacturers.split(', ').map((manufacturer, index) => (
//                           <Chip
//                             key={index}
//                             label={manufacturer.trim()}
//                             size="small"
//                             sx={{ mr: 1, mb: 1 }}
//                           />
//                         ))}
//                       </Box>
//                     )}
                    
//                     {/* Show discount information if applicable */}
//                     {(() => {
//                       const discountInfo = calculateItemDiscount(item);
//                       return discountInfo.discountPercentage > 0 ? (
//                         <Box sx={{ mb: 1 }}>
//                           <Typography variant="body2" sx={{ color: '#4CAF50', fontWeight: 'bold' }}>
//                             {discountInfo.discountPercentage}% discount applied!
//                           </Typography>
//                           <Typography variant="body2" color="text.secondary">
//                             Quantity: {item.quantity} units
//                           </Typography>
//                           {item.availableStock !== undefined && (
//                             <Typography variant="body2" color="text.secondary">
//                               Available: {item.availableStock} units
//                             </Typography>
//                           )}
//                         </Box>
//                       ) : (
//                         <Box sx={{ mb: 1 }}>
//                           <Typography variant="body2" color="text.secondary">
//                             Quantity: {item.quantity} units
//                           </Typography>
//                           {item.availableStock !== undefined && (
//                             <Typography variant="body2" color="text.secondary">
//                               Available: {item.availableStock} units
//                             </Typography>
//                           )}
//                         </Box>
//                       );
//                     })()}
//                   </CardContent>
                  
//                   {/* Quantity Controls */}
//                   <Box sx={{ 
//                     display: 'flex', 
//                     flexDirection: { xs: 'row', sm: 'column' },
//                     justifyContent: { xs: 'space-between', sm: 'space-between' },
//                     alignItems: 'center', 
//                     minWidth: { xs: 'auto', sm: 120 },
//                     gap: { xs: 2, sm: 0 }
//                   }}>
//                     <IconButton
//                       onClick={() => removeFromCart(item.id)}
//                       sx={{ color: '#f44336' }}
//                     >
//                       <Delete />
//                     </IconButton>
                    
//                     <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
//                       <IconButton
//                         onClick={() => handleDecrement(item.id, item.quantity)}
//                         disabled={item.quantity <= 1}
//                         size="small"
//                       >
//                         <Remove />
//                       </IconButton>
                      
//                       <TextField
//                         value={item.quantity}
//                         onChange={(e) => handleQuantityChange(item.id, e.target.value)}
//                         type="number"
//                         slotProps={{ 
//                           input: {
//                             min: 1, 
//                             max: item.availableStock || 999999,
//                             style: { textAlign: 'center' } 
//                           }
//                         }}
//                         sx={{ width: 60 }}
//                         size="small"
//                       />
                      
//                       <IconButton
//                         onClick={() => handleIncrement(item.id, item.quantity)}
//                         size="small"
//                       >
//                         <Add />
//                       </IconButton>
//                     </Box>
//                   </Box>
//                 </Card>
//               ))}
//             </Box>
//           </Grid>
          
//           {/* Order Summary */}
//           <Grid item xs={12} lg={4}>
//             <Paper sx={{ 
//               padding: { xs: '15px', sm: '20px' }, 
//               borderRadius: '8px', 
//               position: { xs: 'static', lg: 'sticky' }, 
//               top: 20 
//             }}>
//               <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
//                 Order Summary
//               </Typography>
              
//               <Box sx={{ mb: 2 }}>
//                 <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
//                   <Typography variant="body2">Subtotal ({getTotalItems()} items)</Typography>
//                   <Typography variant="body2">{formatPrice(getSubtotal())}</Typography>
//                 </Box>
                
//                 {getTotalDiscountAmount() > 0 && (
//                   <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
//                     <Typography variant="body2" sx={{ color: '#4CAF50' }}>Quantity Discounts</Typography>
//                     <Typography variant="body2" sx={{ color: '#4CAF50' }}>
//                       -{formatPrice(getTotalDiscountAmount())}
//                     </Typography>
//                   </Box>
//                 )}
                
//                 <Divider sx={{ my: 2 }} />
                
//                 <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
//                   <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Total</Typography>
//                   <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
//                     {formatPrice(getTotalPriceWithDiscounts())}
//                   </Typography>
//                 </Box>
//               </Box>
              
//               <Button
//                 variant="contained"
//                 fullWidth
//                 onClick={handlePlaceOrder}
//                 disabled={isPlacingOrder || cartItems.length === 0}
//                 sx={{
//                   backgroundColor: '#E85D2E',
//                   color: 'white',
//                   padding: '12px',
//                   fontSize: '16px',
//                   fontWeight: 'bold',
//                   '&:hover': { backgroundColor: '#D64A1A' },
//                   '&:disabled': { backgroundColor: '#ccc' },
//                 }}
//               >
//                 {isPlacingOrder ? (
//                   <>
//                     <CircularProgress size={20} sx={{ mr: 1, color: 'white' }} />
//                     Placing Order...
//                   </>
//                 ) : (
//                   'Place Order'
//                 )}
//               </Button>
              
//               <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', mt: 2, color: '#666' }}>
//                 * Final pricing may vary based on quantity discounts
//               </Typography>
//             </Paper>
//           </Grid>
//         </Grid>
//       </Box>
//     </DealerLayout>
//   );
// };

// export default Cart;






import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  CardMedia,
  Button,
  IconButton,
  TextField,
  Grid,
  Paper,
  Divider,
  Chip,
  CircularProgress,
} from '@mui/material';
import {
  Add,
  Remove,
  Delete,
  ShoppingCartOutlined,
  ArrowBack,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import DealerLayout from '../layouts/DealerLayout';
import { apiRequest } from '../config/api';
import { toast } from 'react-toastify';

// Import images
import logo from '../assets/logo.png';

const Cart = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { 
    cartItems, 
    removeFromCart, 
    updateQuantity, 
    clearCart, 
    clearCartSilently,
    getTotalItems, 
    getTotalPriceWithDiscounts,
    getTotalDiscountAmount,
    getSubtotal,
    calculateItemDiscount,
    calculateItemGST,
    getTotalGSTAmount,
    getSubtotalAfterDiscounts,
    getFinalTotalWithGST,
    refreshStockInfo
  } = useCart();
  
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Refresh stock info when cart page loads (only once)
  useEffect(() => {
    if (cartItems.length > 0) {
      refreshStockInfo();
    }
  }, []); // Empty dependency array - only run once on mount

  const handleQuantityChange = (productId, newQuantity) => {
    const quantity = parseInt(newQuantity);
    if (quantity >= 1) {
      const cartItem = cartItems.find(item => item.id === productId);
      if (cartItem && cartItem.availableStock !== undefined && quantity > cartItem.availableStock) {
        toast.error(`Only ${cartItem.availableStock} units available for ${cartItem.name}`);
        return;
      }
      updateQuantity(productId, quantity);
    }
  };

  const handleIncrement = (productId, currentQuantity) => {
    const cartItem = cartItems.find(item => item.id === productId);
    if (cartItem && cartItem.availableStock !== undefined && (currentQuantity + 1) > cartItem.availableStock) {
      toast.error(`Only ${cartItem.availableStock} units available for ${cartItem.name}`);
      return;
    }
    updateQuantity(productId, currentQuantity + 1);
  };

  const handleDecrement = (productId, currentQuantity) => {
    if (currentQuantity > 1) {
      updateQuantity(productId, currentQuantity - 1);
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price);
  };

  const handlePlaceOrder = async () => {
    setIsPlacingOrder(true);
    
    try {
      // Prepare order data
      const orderData = {
        items: cartItems.map(item => {
          const discountInfo = calculateItemDiscount(item);
          const gstInfo = calculateItemGST(item);
          return {
            productId: item.id,
            productName: item.name,
            category: item.category,
            manufacturers: item.manufacturers,
            capacity: item.capacity,
            quantity: item.quantity,
            unitPrice: typeof item.sellingPrice === 'number' ? item.sellingPrice : parseFloat(item.price.match(/[\d,]+/)[0].replace(/,/g, '')),
            gstPercentage: gstInfo.gstPercentage,
            gstAmount: gstInfo.gstAmount,
            discountPercentage: discountInfo.discountPercentage,
            discountAmount: discountInfo.discountAmount,
            finalPrice: discountInfo.finalPrice,
            finalPriceWithGST: gstInfo.finalPriceWithGST,
            baseTotal: discountInfo.baseTotal
          };
        }),
        summary: {
          subtotal: getSubtotal(),
          totalDiscount: getTotalDiscountAmount(),
          subtotalAfterDiscounts: getSubtotalAfterDiscounts(),
          totalGST: getTotalGSTAmount(),
          finalTotal: getFinalTotalWithGST(),
          totalItems: getTotalItems()
        },
        dealer: {
          name: user?.fullName || user?.username,
          email: user?.email,
          username: user?.username
        }
      };

      // console.log('🚀 Placing order with data:', orderData);

      // Send order to backend
      const response = await apiRequest('/orders/place', {
        method: 'POST',
        body: JSON.stringify(orderData),
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // console.log('📦 Order response:', response);

      if (response.success) {
        // console.log('✅ Order placed successfully, clearing cart...');
        toast.success('Order placed successfully! You will receive a confirmation email shortly.');
        clearCartSilently(false); // Don't show "Cart cleared" toast when order is placed
        // console.log('🔄 Navigating to products page...');
        navigate('/products');
      } else {
        console.error('❌ Order failed:', response);
        toast.error(response.message || 'Failed to place order');
      }
    } catch (error) {
      console.error('💥 Error placing order:', error);
      toast.error('Failed to place order. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <DealerLayout>
        <Box sx={{ padding: '20px' }}>
          {/* Header */}
          <Paper
            sx={{
              padding: '20px',
              marginBottom: '20px',
              borderRadius: '8px',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <img
                src={logo}
                alt="EverOn Energies"
                style={{ height: '40px' }}
              />
              <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                Shopping Cart
              </Typography>
            </Box>
            
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate('/products')}
              sx={{ color: '#E85D2E' }}
            >
              Back to Products
            </Button>
          </Paper>

          {/* Empty Cart */}
          <Paper
            sx={{
              padding: '60px 20px',
              textAlign: 'center',
              borderRadius: '8px',
            }}
          >
            <ShoppingCartOutlined 
              sx={{ 
                fontSize: 80, 
                color: '#ccc', 
                mb: 2 
              }} 
            />
            <Typography variant="h6" sx={{ mb: 2, color: '#666' }}>
              Your cart is empty
            </Typography>
            <Typography variant="body2" sx={{ mb: 3, color: '#999' }}>
              Add some products to get started
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate('/products')}
              sx={{
                backgroundColor: '#E85D2E',
                '&:hover': { backgroundColor: '#D64A1A' },
              }}
            >
              Browse Products
            </Button>
          </Paper>
        </Box>
      </DealerLayout>
    );
  }

  return (
    <DealerLayout>
      <Box sx={{ padding: { xs: '10px', sm: '20px' } }}>
        {/* Header */}
        <Paper
          sx={{
            padding: '20px',
            marginBottom: '20px',
            borderRadius: '8px',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <img
              src={logo}
              alt="EverOn Energies"
              style={{ height: '40px' }}
            />
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
              Shopping Cart ({getTotalItems()} items)
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate('/products')}
              sx={{ color: '#E85D2E' }}
            >
              Back to Products
            </Button>
            <Button
              startIcon={<Delete />}
              onClick={clearCart}
              sx={{ color: '#f44336' }}
            >
              Clear Cart
            </Button>
          </Box>
        </Paper>

        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', lg: 'row' },
          gap: { xs: 2, sm: 3 }
        }}>
          {/* Order Summary */}
          <Box sx={{ 
            width: { xs: '100%', lg: '33.33%' },
            order: { xs: 1, lg: 2 }
          }}>
            <Paper sx={{ 
              padding: { xs: '15px', sm: '20px' }, 
              borderRadius: '8px', 
              position: { xs: 'static', lg: 'sticky' }, 
              top: 20 
            }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                Order Summary
              </Typography>
              
              <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Subtotal ({getTotalItems()} items)</Typography>
                  <Typography variant="body2">{formatPrice(getSubtotal())}</Typography>
                </Box>
                
                {getTotalDiscountAmount() > 0 && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography variant="body2" sx={{ color: '#4CAF50' }}>Quantity Discounts</Typography>
                    <Typography variant="body2" sx={{ color: '#4CAF50' }}>
                      -{formatPrice(getTotalDiscountAmount())}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2">Subtotal after discounts</Typography>
                  <Typography variant="body2">{formatPrice(getSubtotalAfterDiscounts())}</Typography>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" sx={{ color: '#E85D2E' }}>Total GST</Typography>
                  <Typography variant="body2" sx={{ color: '#E85D2E' }}>
                    +{formatPrice(getTotalGSTAmount())}
                  </Typography>
                </Box>
                
                <Divider sx={{ my: 2 }} />
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Final Total</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                    {formatPrice(getFinalTotalWithGST())}
                  </Typography>
                </Box>
              </Box>
              
              <Button
                variant="contained"
                fullWidth
                onClick={handlePlaceOrder}
                disabled={isPlacingOrder || cartItems.length === 0}
                sx={{
                  backgroundColor: '#E85D2E',
                  color: 'white',
                  padding: '12px',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  '&:hover': { backgroundColor: '#D64A1A' },
                  '&:disabled': { backgroundColor: '#ccc' },
                }}
              >
                {isPlacingOrder ? (
                  <>
                    <CircularProgress size={20} sx={{ mr: 1, color: 'white' }} />
                    Placing Order...
                  </>
                ) : (
                  'Place Order'
                )}
              </Button>
              
              <Typography variant="caption" sx={{ display: 'block', textAlign: 'center', mt: 2, color: '#666' }}>
                * Final pricing may vary based on quantity discounts
              </Typography>
            </Paper>
          </Box>

          {/* Cart Items */}
          <Box sx={{ 
            width: { xs: '100%', lg: '66.67%' },
            order: { xs: 2, lg: 1 }
          }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {cartItems.map((item) => (
                <Card key={item.id} sx={{ 
                  display: 'flex', 
                  flexDirection: { xs: 'column', sm: 'row' },
                  padding: { xs: '12px', sm: '16px' }
                }}>
                  {/* Product Image */}
                  <CardMedia
                    component="img"
                    sx={{ 
                      width: { xs: '100%', sm: 120 }, 
                      height: { xs: 200, sm: 120 }, 
                      objectFit: 'cover', 
                      borderRadius: '8px',
                      mb: { xs: 2, sm: 0 }
                    }}
                    image={item.imageUrl || `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3E${encodeURIComponent(item.category || 'Product')}%3C/text%3E%3C/svg%3E`}
                    alt={item.name}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3E${encodeURIComponent(item.category || 'Product')}%3C/text%3E%3C/svg%3E`;
                    }}
                  />
                  
                  {/* Product Details */}
                  <CardContent sx={{ 
                    flex: 1, 
                    padding: { xs: '0', sm: '0 16px' },
                    '&:last-child': { pb: { xs: 2, sm: 0 } }
                  }}>
                    <Typography variant="h6" sx={{ 
                      fontWeight: 'bold', 
                      mb: 1,
                      fontSize: { xs: '1rem', sm: '1.25rem' }
                    }}>
                      {item.name}
                    </Typography>
                    
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      Category: {item.category}
                    </Typography>
                    
                    {item.capacity && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                        Capacity: {item.capacity}
                    </Typography>
                    )}
                    
                    {item.manufacturers && (
                      <Box sx={{ mb: 2 }}>
                        {item.manufacturers.split(', ').map((manufacturer, index) => (
                          <Chip
                            key={index}
                            label={manufacturer.trim()}
                            size="small"
                            sx={{ mr: 1, mb: 1 }}
                          />
                        ))}
                      </Box>
                    )}

                    {/* GST Information */}
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                      GST: <span style={{ fontWeight: 'bold', color: '#E85D2E' }}>{item.gst || 0}%</span>
                    </Typography>
                    
                    {/* Show discount information if applicable */}
                    {(() => {
                      const discountInfo = calculateItemDiscount(item);
                      return discountInfo.discountPercentage > 0 ? (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="body2" sx={{ color: '#4CAF50', fontWeight: 'bold' }}>
                            {discountInfo.discountPercentage}% discount applied!
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Quantity: {item.quantity} units
                          </Typography>
                          {item.availableStock !== undefined && (
                            <Typography variant="body2" color="text.secondary">
                              Available: {item.availableStock} units
                            </Typography>
                          )}
                        </Box>
                      ) : (
                        <Box sx={{ mb: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Quantity: {item.quantity} units
                          </Typography>
                          {item.availableStock !== undefined && (
                            <Typography variant="body2" color="text.secondary">
                              Available: {item.availableStock} units
                            </Typography>
                          )}
                        </Box>
                      );
                    })()}
                  </CardContent>
                  
                  {/* Quantity Controls */}
                  <Box sx={{ 
                    display: 'flex', 
                    flexDirection: { xs: 'row', sm: 'column' },
                    justifyContent: { xs: 'space-between', sm: 'space-between' },
                    alignItems: 'center', 
                    minWidth: { xs: 'auto', sm: 120 },
                    gap: { xs: 2, sm: 0 }
                  }}>
                    <IconButton
                      onClick={() => removeFromCart(item.id)}
                      sx={{ color: '#f44336' }}
                    >
                      <Delete />
                    </IconButton>
                    
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <IconButton
                        onClick={() => handleDecrement(item.id, item.quantity)}
                        disabled={item.quantity <= 1}
                        size="small"
                      >
                        <Remove />
                      </IconButton>
                      
                      <TextField
                        value={item.quantity}
                        onChange={(e) => handleQuantityChange(item.id, e.target.value)}
                        type="number"
                        slotProps={{ 
                          input: {
                            min: 1, 
                            max: item.availableStock || 999999,
                            style: { textAlign: 'center' } 
                          }
                        }}
                        sx={{ width: 60 }}
                        size="small"
                      />
                      
                      <IconButton
                        onClick={() => handleIncrement(item.id, item.quantity)}
                        size="small"
                      >
                        <Add />
                      </IconButton>
                    </Box>
                  </Box>
                </Card>
              ))}
            </Box>
          </Box>
        </Box>
      </Box>
    </DealerLayout>
  );
};

export default Cart;