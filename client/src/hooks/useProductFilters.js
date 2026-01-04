import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import config from '../config/env';

const API_BASE_URL = config.API_BASE_URL;

export const useProductFilters = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [allManufacturers, setAllManufacturers] = useState([]);
  const [filteredManufacturers, setFilteredManufacturers] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All Categories');
  const [selectedManufacturers, setSelectedManufacturers] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Fetch categories
  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/filters/categories`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        setCategories(data.data.categories);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  }, []);

  // Fetch all manufacturers
  const fetchAllManufacturers = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/filters/manufacturers`, {
        credentials: 'include',
      });
      const data = await response.json();
      if (data.success) {
        setAllManufacturers(data.data.manufacturers);
      }
    } catch (error) {
      console.error('Error fetching manufacturers:', error);
    }
  }, []);

  // Fetch manufacturers for specific category
  const fetchCategoryManufacturers = useCallback(async (categoryId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/products/filters/manufacturers/${categoryId}`, {
        credentials: 'include',
      });
      const data = await response.json();
      
      if (data.success) {
        // Only show manufacturers if there are any for this category
        const manufacturers = data.data.manufacturers || [];
        setFilteredManufacturers(manufacturers);
        
        // Set manufacturer state - only if there are manufacturers
        const manufacturerState = {};
        if (manufacturers.length > 0) {
          manufacturers.forEach(manufacturer => {
            manufacturerState[manufacturer.name] = true;
          });
        }
        setSelectedManufacturers(manufacturerState);
      }
    } catch (error) {
      console.error('Error fetching category manufacturers:', error);
      setFilteredManufacturers([]);
      setSelectedManufacturers({});
    }
  }, []);

  // Fetch products with current filters
  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      
      // Check if any manufacturers are selected
      const checkedManufacturers = Object.keys(selectedManufacturers).filter(
        manufacturer => selectedManufacturers[manufacturer]
      );
      
      // If no manufacturers are available for the selected category, show no products
      if (filteredManufacturers.length === 0 && selectedCategory !== 'All Categories') {
        setProducts([]);
        return;
      }
      
      // If no manufacturers are selected, show no products
      if (checkedManufacturers.length === 0 && Object.keys(selectedManufacturers).length > 0) {
        setProducts([]);
        return;
      }
      
      const params = new URLSearchParams();
      
      if (searchQuery) params.append('search', searchQuery);
      
      // Add selected category
      if (selectedCategory && selectedCategory !== 'All Categories') {
        params.append('category', selectedCategory);
      }
      
      // Add selected manufacturers
      checkedManufacturers.forEach(manufacturer => {
        params.append('manufacturers', manufacturer);
      });

      const response = await fetch(`${API_BASE_URL}/products?${params}`, {
        credentials: 'include',
      });

      const data = await response.json();
      if (data.success) {
        setProducts(data.data.products);
      } else {
        toast.error('Failed to fetch products');
      }
    } catch (error) {
      toast.error('Error fetching products');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, selectedManufacturers, filteredManufacturers]);

  // Handle category change
  const handleCategoryChange = useCallback(async (categoryName) => {
    setSelectedCategory(categoryName);
    
    if (categoryName === 'All Categories') {
      setFilteredManufacturers(allManufacturers);
      // Set all manufacturers as checked
      const manufacturerState = {};
      allManufacturers.forEach(manufacturer => {
        manufacturerState[manufacturer.name] = true;
      });
      setSelectedManufacturers(manufacturerState);
    } else {
      // Find category and fetch its manufacturers
      const category = categories.find(cat => cat.name === categoryName);
      if (category) {
        await fetchCategoryManufacturers(category.id);
      } else {
        setFilteredManufacturers([]);
        setSelectedManufacturers({});
      }
    }
  }, [categories, allManufacturers, fetchCategoryManufacturers]);

  // Handle manufacturer checkbox change
  const handleManufacturerChange = useCallback((manufacturerName) => {
    setSelectedManufacturers(prev => ({
      ...prev,
      [manufacturerName]: !prev[manufacturerName]
    }));
  }, []);

  // Handle search change
  const handleSearchChange = useCallback((query) => {
    setSearchQuery(query);
  }, []);

  // Initialize data
  useEffect(() => {
    const initializeData = async () => {
      await fetchCategories();
      await fetchAllManufacturers();
    };
    initializeData();
  }, []); // Remove dependencies to prevent infinite loops

  // Initialize manufacturers when data is loaded (only on initial load)
  useEffect(() => {
    if (allManufacturers.length > 0 && !isInitialized) {
      setFilteredManufacturers(allManufacturers);
      // Set all manufacturers as checked by default
      const manufacturerState = {};
      allManufacturers.forEach(manufacturer => {
        manufacturerState[manufacturer.name] = true;
      });
      setSelectedManufacturers(manufacturerState);
      setIsInitialized(true);
    }
  }, [allManufacturers, isInitialized]);

  // Update filteredManufacturers when allManufacturers changes and we're in "All Categories" mode
  useEffect(() => {
    if (selectedCategory === 'All Categories' && allManufacturers.length > 0 && isInitialized) {
      setFilteredManufacturers(allManufacturers);
      // Update selectedManufacturers to include new manufacturers
      setSelectedManufacturers(prev => {
        const newState = { ...prev };
        allManufacturers.forEach(manufacturer => {
          if (!(manufacturer.name in newState)) {
            newState[manufacturer.name] = true; // New manufacturers are selected by default
          }
        });
        return newState;
      });
    }
    // Don't do anything if we're not in "All Categories" mode - let handleCategoryChange handle it
  }, [allManufacturers, selectedCategory, isInitialized]);

  // Fetch products when filters change (with debouncing)
  useEffect(() => {
    if (categories.length > 0 && allManufacturers.length > 0) {
      const timeoutId = setTimeout(() => {
        fetchProducts();
      }, 300); // Debounce API calls
      
      return () => clearTimeout(timeoutId);
    }
  }, [searchQuery, selectedCategory, selectedManufacturers, categories.length, allManufacturers.length, filteredManufacturers.length]);

  // Refresh all data (for admin operations)
  const refreshData = useCallback(async () => {
    await fetchCategories();
    await fetchAllManufacturers();
    await fetchProducts();
  }, [fetchCategories, fetchAllManufacturers, fetchProducts]);

  // Refresh current category manufacturers (for admin operations)
  const refreshCurrentCategoryManufacturers = useCallback(async () => {
    if (selectedCategory && selectedCategory !== 'All Categories') {
      const category = categories.find(cat => cat.name === selectedCategory);
      if (category) {
        await fetchCategoryManufacturers(category.id);
      }
    } else {
      // If "All Categories" is selected, refresh all manufacturers first
      await fetchAllManufacturers();
      // The useEffect will handle updating filteredManufacturers and selectedManufacturers
    }
  }, [selectedCategory, categories, fetchCategoryManufacturers, fetchAllManufacturers]);

  return {
    // Data
    products,
    categories,
    allManufacturers,
    filteredManufacturers,
    selectedCategory,
    selectedManufacturers,
    searchQuery,
    loading,
    
    // Actions
    handleCategoryChange,
    handleManufacturerChange,
    handleSearchChange,
    refreshData,
    refreshCurrentCategoryManufacturers,
    
    // Direct access to fetch functions for admin operations
    fetchCategories,
    fetchAllManufacturers,
    fetchProducts
  };
};