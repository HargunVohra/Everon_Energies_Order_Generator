import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import config from '../config/env';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const toastTimeoutRef = useRef({});
  
  // Confirmation dialog states
  const [removeConfirmDialog, setRemoveConfirmDialog] = useState(false);
  const [clearConfirmDialog, setClearConfirmDialog] = useState(false);
  const [itemToRemove, setItemToRemove] = useState(null);

  // Debounced refresh function to prevent excessive API calls
  const debouncedRefreshStockInfo = useRef(null);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('dealerCart');
    if (savedCart) {
      try {
        const parsedCart = JSON.parse(savedCart);
        setCartItems(parsedCart);
        // Refresh stock and discount data for existing items (only once)
        // This will also update GST data for existing cart items
        if (parsedCart.length > 0) {
          refreshStockAndDiscountsForAllItems(parsedCart);
        }
      } catch (error) {
        console.error('Error loading cart from localStorage:', error);
        localStorage.removeItem('dealerCart');
      }
    }
  }, []); // Empty dependency array to run only once

  // Function to refresh both stock and discounts for all cart items
  const refreshStockAndDiscountsForAllItems = async (items) => {
    // console.log('🔄 Refreshing stock and discounts for all cart items...');
    const updatedItems = await Promise.all(
      items.map(async (item) => {
        try {
          // Fetch product details for stock info
          const productResponse = await fetch(`${config.API_BASE_URL}/products/${item.id}`, {
            credentials: 'include',
          });
          const productData = await productResponse.json();
          
          // Fetch discount info
          const discountResponse = await fetch(`${config.API_BASE_URL}/products/${item.id}/discounts`, {
            credentials: 'include',
          });
          const discountData = await discountResponse.json();
          
          let updatedItem = { ...item };
          
          if (productData.success) {
            updatedItem.availableStock = productData.data.product.quantity;
            updatedItem.gst = productData.data.product.gst; // Update GST from fresh product data
            // console.log(`✅ Updated stock for ${item.name}: ${productData.data.product.quantity}`);
          }
          
          if (discountData.success) {
            updatedItem.discounts = discountData.data.discounts;
            // console.log(`✅ Updated discounts for ${item.name}:`, discountData.data.discounts);
          }
          
          return updatedItem;
        } catch (error) {
          console.error(`Error fetching data for ${item.name}:`, error);
          return item;
        }
      })
    );
    
    setCartItems(updatedItems);
  };

  // Function to refresh stock information for cart items
  const refreshStockInfo = async () => {
    if (cartItems.length === 0) return;
    
    // Reduce console spam - only log once
    // console.log(`🔄 Refreshing stock information for ${cartItems.length} cart items...`);
    const updatedItems = await Promise.all(
      cartItems.map(async (item) => {
        try {
          const response = await fetch(`${config.API_BASE_URL}/products/${item.id}`, {
            credentials: 'include',
          });
          const data = await response.json();
          if (data.success) {
            const updatedStock = data.data.product.quantity;
            const updatedGST = data.data.product.gst;
            
            // Only show warning if stock changed and quantity exceeds available stock
            // Prevent duplicate warnings by checking if stock actually changed
            if (item.quantity > updatedStock && item.availableStock !== updatedStock) {
              const warningKey = `stock-warning-${item.id}`;
              
              // Clear existing timeout for this warning
              if (toastTimeoutRef.current[warningKey]) {
                clearTimeout(toastTimeoutRef.current[warningKey]);
              }
              
              // Set new timeout to prevent spam
              toastTimeoutRef.current[warningKey] = setTimeout(() => {
                toast.warning(`${item.name} quantity in cart (${item.quantity}) exceeds available stock (${updatedStock})`);
                delete toastTimeoutRef.current[warningKey];
              }, 500);
            }
            
            return { ...item, availableStock: updatedStock, gst: updatedGST };
          }
        } catch (error) {
          console.error(`Error fetching stock for ${item.name}:`, error);
        }
        return item;
      })
    );
    
    setCartItems(updatedItems);
  };

  // Create debounced version of refreshStockInfo
  React.useEffect(() => {
    debouncedRefreshStockInfo.current = (() => {
      let timeoutId;
      return () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
          refreshStockInfo();
        }, 1000); // Wait 1 second before making API calls
      };
    })();

    // Cleanup function
    return () => {
      if (debouncedRefreshStockInfo.current) {
        // Clear any pending timeouts
        Object.values(toastTimeoutRef.current).forEach(timeoutId => {
          if (timeoutId) clearTimeout(timeoutId);
        });
        toastTimeoutRef.current = {};
      }
    };
  }, [cartItems]);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('dealerCart', JSON.stringify(cartItems));
  }, [cartItems]);

  // Debounced toast function to prevent duplicates
  const showToast = (message, productId) => {
    const key = `${productId}-${message}`;
    
    // Clear existing timeout for this message
    if (toastTimeoutRef.current[key]) {
      clearTimeout(toastTimeoutRef.current[key]);
    }
    
    // Set new timeout
    toastTimeoutRef.current[key] = setTimeout(() => {
      toast.success(message);
      delete toastTimeoutRef.current[key];
    }, 100);
  };

  // Add item to cart
  const addToCart = async (product, quantity = 1) => {
    // Check if product has sufficient stock
    if (product.quantity !== undefined && product.quantity < quantity) {
      toast.error(`Only ${product.quantity} units available for ${product.name}`);
      return;
    }

    // Check if adding this quantity would exceed available stock
    const existingQuantity = getItemQuantity(product.id);
    const totalQuantity = existingQuantity + quantity;
    
    if (product.quantity !== undefined && product.quantity < totalQuantity) {
      const availableToAdd = product.quantity - existingQuantity;
      if (availableToAdd <= 0) {
        toast.error(`${product.name} is already at maximum available quantity in your cart`);
        return;
      } else {
        toast.error(`Only ${availableToAdd} more units can be added for ${product.name} (${product.quantity} total available)`);
        return;
      }
    }

    // Fetch discount information for the product
    let discounts = [];
    try {
      // console.log(`🔍 Fetching discounts for product ${product.id}...`);
      const response = await fetch(`${config.API_BASE_URL}/products/${product.id}/discounts`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        discounts = data.data.discounts;
        // console.log(`✅ Found ${discounts.length} discounts for ${product.name}:`, discounts);
      } else {
        // console.log(`❌ No discounts found for ${product.name}`);
      }
    } catch (error) {
      console.error('Error fetching discounts:', error);
    }

    setCartItems(prevItems => {
      const existingItem = prevItems.find(item => item.id === product.id);
      
      if (existingItem) {
        // Update quantity if item already exists
        const updatedItems = prevItems.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + quantity, discounts, availableStock: product.quantity, gst: parseFloat(product.gst) || 0 }
            : item
        );
        showToast(`Updated ${product.name} quantity in cart`, product.id);
        return updatedItems;
      } else {
        // Add new item to cart
        const newItem = {
          id: product.id,
          name: product.name,
          price: product.price,
          sellingPrice: product.sellingPrice,
          gst: parseFloat(product.gst) || 0,
          category: product.category,
          manufacturers: product.manufacturers,
          capacity: product.capacity,
          imageUrl: product.imageUrl,
          quantity: quantity,
          discounts: discounts,
          availableStock: product.quantity,
          addedAt: new Date().toISOString()
        };
        showToast(`${product.name} added to cart`, product.id);
        return [...prevItems, newItem];
      }
    });
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    const item = cartItems.find(item => item.id === productId);
    if (item) {
      setItemToRemove(item);
      setRemoveConfirmDialog(true);
    }
  };

  // Remove item from cart without confirmation (for quantity updates)
  const removeFromCartSilently = (productId) => {
    setCartItems(prevItems => prevItems.filter(item => item.id !== productId));
  };

  // Confirm remove item from cart
  const confirmRemoveFromCart = () => {
    if (itemToRemove) {
      setCartItems(prevItems => prevItems.filter(item => item.id !== itemToRemove.id));
      toast.success(`${itemToRemove.name} removed from cart`);
      setRemoveConfirmDialog(false);
      setItemToRemove(null);
    }
  };

  // Cancel remove item from cart
  const cancelRemoveFromCart = () => {
    setRemoveConfirmDialog(false);
    setItemToRemove(null);
  };

  // Update item quantity
  const updateQuantity = async (productId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCartSilently(productId);
      return;
    }

    // Find the item in cart to check available stock
    const cartItem = cartItems.find(item => item.id === productId);
    if (cartItem && cartItem.availableStock !== undefined && newQuantity > cartItem.availableStock) {
      toast.error(`Only ${cartItem.availableStock} units available for ${cartItem.name}`);
      return;
    }

    // Fetch fresh discount information when quantity changes
    let discounts = [];
    try {
      const response = await fetch(`${config.API_BASE_URL}/products/${productId}/discounts`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        discounts = data.data.discounts;
      }
    } catch (error) {
      console.error('Error fetching discounts:', error);
    }

    setCartItems(prevItems =>
      prevItems.map(item =>
        item.id === productId
          ? { ...item, quantity: newQuantity, discounts }
          : item
      )
    );
  };

  // Clear entire cart
  const clearCart = (showToastMessage = true) => {
    if (cartItems.length > 0) {
      setClearConfirmDialog(true);
    }
  };

  // Confirm clear cart
  const confirmClearCart = () => {
    setCartItems([]);
    setClearConfirmDialog(false);
    toast.success('Cart cleared');
  };

  // Cancel clear cart
  const cancelClearCart = () => {
    setClearConfirmDialog(false);
  };

  // Clear cart without confirmation (for order placement)
  const clearCartSilently = (showToastMessage = true) => {
    setCartItems([]);
    if (showToastMessage) {
      toast.success('Cart cleared');
    }
  };

  // Get total items count
  const getTotalItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  // Calculate discount for a specific item based on quantity
  const calculateItemDiscount = (item) => {
    // Extract numeric price from sellingPrice (number) or parse from price string
    let basePrice = 0;
    if (typeof item.sellingPrice === 'number') {
      basePrice = item.sellingPrice;
    } else if (typeof item.price === 'string') {
      // Parse price string like "Rs 5,000" to get numeric value
      const priceMatch = item.price.match(/[\d,]+/);
      if (priceMatch) {
        basePrice = parseFloat(priceMatch[0].replace(/,/g, ''));
      }
    } else if (typeof item.price === 'number') {
      basePrice = item.price;
    }

    if (basePrice === 0 || isNaN(basePrice)) {
      console.error('Invalid price for item:', item);
      return { discountPercentage: 0, discountAmount: 0, finalPrice: 0, baseTotal: 0 };
    }

    const baseTotal = basePrice * item.quantity;

    // Debug logging
    // console.log(`🔍 Calculating discount for ${item.name}:`, {
    //   quantity: item.quantity,
    //   basePrice: basePrice,
    //   baseTotal: baseTotal,
    //   discounts: item.discounts
    // });

    if (!item.discounts || item.discounts.length === 0) {
      // console.log(`❌ No discounts for ${item.name}`);
      return { 
        discountPercentage: 0, 
        discountAmount: 0, 
        finalPrice: baseTotal,
        baseTotal: baseTotal
      };
    }

    // Sort discounts by quantity in descending order to find the highest applicable discount
    const sortedDiscounts = [...item.discounts].sort((a, b) => b.quantity - a.quantity);
    
    // Find the applicable discount tier
    const applicableDiscount = sortedDiscounts.find(discount => item.quantity >= discount.quantity);
    
    if (applicableDiscount) {
      const discountAmount = (baseTotal * applicableDiscount.percentage) / 100;
      const finalPrice = baseTotal - discountAmount;
      
      // console.log(`✅ Applied ${applicableDiscount.percentage}% discount to ${item.name}:`, {
      //   baseTotal: baseTotal,
      //   discountAmount: discountAmount,
      //   finalPrice: finalPrice
      // });
      
      return {
        discountPercentage: applicableDiscount.percentage,
        discountAmount,
        finalPrice,
        baseTotal: baseTotal
      };
    }

    // console.log(`❌ No applicable discount for ${item.name} (quantity: ${item.quantity})`);
    return { 
      discountPercentage: 0, 
      discountAmount: 0, 
      finalPrice: baseTotal,
      baseTotal: baseTotal
    };
  };

  // Calculate GST for a specific item
  const calculateItemGST = (item) => {
    const discountInfo = calculateItemDiscount(item);
    const gstPercentage = parseFloat(item.gst) || 0;
    const gstAmount = (discountInfo.finalPrice * gstPercentage) / 100;
    
    return {
      gstPercentage,
      gstAmount,
      priceAfterDiscount: discountInfo.finalPrice,
      finalPriceWithGST: discountInfo.finalPrice + gstAmount
    };
  };

  // Get total GST amount for all items
  const getTotalGSTAmount = () => {
    return cartItems.reduce((total, item) => {
      const gstInfo = calculateItemGST(item);
      return total + gstInfo.gstAmount;
    }, 0);
  };

  // Get subtotal after discounts but before GST
  const getSubtotalAfterDiscounts = () => {
    return getTotalPriceWithDiscounts();
  };

  // Get final total including GST
  const getFinalTotalWithGST = () => {
    return getTotalPriceWithDiscounts() + getTotalGSTAmount();
  };

  // Get total price with discounts applied
  const getTotalPriceWithDiscounts = () => {
    return cartItems.reduce((total, item) => {
      const itemCalculation = calculateItemDiscount(item);
      return total + itemCalculation.finalPrice;
    }, 0);
  };

  // Get total discount amount
  const getTotalDiscountAmount = () => {
    return cartItems.reduce((total, item) => {
      const itemCalculation = calculateItemDiscount(item);
      return total + itemCalculation.discountAmount;
    }, 0);
  };

  // Get subtotal before discounts
  const getSubtotal = () => {
    return cartItems.reduce((total, item) => {
      // Extract numeric price from sellingPrice (number) or parse from price string
      let basePrice = 0;
      if (typeof item.sellingPrice === 'number') {
        basePrice = item.sellingPrice;
      } else if (typeof item.price === 'string') {
        // Parse price string like "Rs 5,000" to get numeric value
        const priceMatch = item.price.match(/[\d,]+/);
        if (priceMatch) {
          basePrice = parseFloat(priceMatch[0].replace(/,/g, ''));
        }
      } else if (typeof item.price === 'number') {
        basePrice = item.price;
      }
      
      return total + (basePrice * item.quantity);
    }, 0);
  };

  // Check if item is in cart
  const isInCart = (productId) => {
    return cartItems.some(item => item.id === productId);
  };

  // Get item quantity in cart
  const getItemQuantity = (productId) => {
    const item = cartItems.find(item => item.id === productId);
    return item ? item.quantity : 0;
  };

  const value = {
    cartItems,
    addToCart,
    removeFromCart,
    removeFromCartSilently,
    updateQuantity,
    clearCart,
    clearCartSilently,
    getTotalItems,
    getTotalPrice: getTotalPriceWithDiscounts, // Use discounted total as default
    getTotalPriceWithDiscounts,
    getTotalDiscountAmount,
    getSubtotal,
    calculateItemDiscount,
    calculateItemGST,
    getTotalGSTAmount,
    getSubtotalAfterDiscounts,
    getFinalTotalWithGST,
    isInCart,
    getItemQuantity,
    refreshStockInfo: () => {
      if (debouncedRefreshStockInfo.current) {
        debouncedRefreshStockInfo.current();
      }
    },
  };

  return (
    <CartContext.Provider value={value}>
      {children}
      
      {/* Remove Item Confirmation Dialog */}
      <Dialog open={removeConfirmDialog} onClose={cancelRemoveFromCart}>
        <DialogTitle>Remove Item from Cart</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to remove "{itemToRemove?.name}" from your cart?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelRemoveFromCart}>Cancel</Button>
          <Button 
            onClick={confirmRemoveFromCart}
            variant="contained"
            color="error"
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>

      {/* Clear Cart Confirmation Dialog */}
      <Dialog open={clearConfirmDialog} onClose={cancelClearCart}>
        <DialogTitle>Clear Cart</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to clear all items from your cart? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelClearCart}>Cancel</Button>
          <Button 
            onClick={confirmClearCart}
            variant="contained"
            color="error"
          >
            Clear Cart
          </Button>
        </DialogActions>
      </Dialog>
    </CartContext.Provider>
  );
};