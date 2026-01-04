import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Button,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Pagination,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  Checkbox,
  FormControlLabel,
} from '@mui/material';
import {
  Search,
  Visibility,
  Delete,
  Refresh,
  GetApp,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import DashboardLayout from '../layouts/DashboardLayout';
import { apiRequest } from '../config/api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { Document, Packer, Table as DocxTable, TableRow as DocxTableRow, TableCell as DocxTableCell, WidthType, TextRun, Paragraph, AlignmentType, BorderStyle } from 'docx';
import { saveAs } from 'file-saver';

// Import logo
import logo from '../assets/logo.png';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  
  // Selection states
  const [selectedOrders, setSelectedOrders] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  
  // Dialog states
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  
  // Selected order states
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);

  const formatPrice = (price) => {
    // Handle null, undefined, or empty values
    if (price === null || price === undefined || price === '') {
      return '₹0.00';
    }

    // Convert to number if it's a string
    const numericAmount = typeof price === 'string' ? parseFloat(price) : price;
    
    // Handle invalid numbers
    if (isNaN(numericAmount)) {
      return '₹0.00';
    }

    try {
      // Use manual formatting to ensure proper rupee symbol (₹ for UI, Rs for PDF)
      return '₹' + numericAmount.toLocaleString('en-IN', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      });
    } catch (error) {
      console.error('Currency formatting error:', error);
      return `₹${numericAmount.toFixed(2)}`;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Fetch orders
  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '5',
        search: searchQuery
      });

      const response = await apiRequest(`/orders?${params}`);
      
      if (response.success) {
        setOrders(response.data.orders);
        setTotalPages(response.data.pagination.totalPages);
        setTotalCount(response.data.pagination.totalCount);
        
        // Don't change select all state when fetching orders
        // The select all state should persist across page changes
      } else {
        console.error('❌ Failed to fetch orders:', response.message);
        toast.error(response.message || 'Failed to fetch orders');
      }
    } catch (error) {
      console.error('💥 Error fetching orders:', error);
      toast.error('Failed to fetch orders. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Check if all orders are selected (for select all checkbox state)
  const checkSelectAllState = async () => {
    try {
      const params = new URLSearchParams({
        search: searchQuery
      });
      
      const response = await apiRequest(`/orders/all-ids?${params}`);
      
      if (response.success) {
        const allOrderIds = response.data.orderIds;
        const allSelected = allOrderIds.length > 0 && allOrderIds.every(id => selectedOrders.includes(id));
        setSelectAll(allSelected);
      }
    } catch (error) {
      console.error('Error checking select all state:', error);
    }
  };

  // Handle search
  const handleSearch = (value) => {
    setSearchQuery(value);
    setCurrentPage(1); // Reset to first page when searching
    // Reset selections when search changes
    setSelectedOrders([]);
    setSelectAll(false);
  };

  // Handle page change
  const handlePageChange = (event, page) => {
    setCurrentPage(page);
  };

  // Handle individual order selection
  const handleOrderSelect = (orderId) => {
    setSelectedOrders(prev => {
      if (prev.includes(orderId)) {
        const newSelection = prev.filter(id => id !== orderId);
        // If we deselect any order, uncheck select all
        setSelectAll(false);
        return newSelection;
      } else {
        const newSelection = [...prev, orderId];
        // Don't automatically set select all to true for individual selections
        return newSelection;
      }
    });
  };

  // Handle select all across all pages
  const handleSelectAll = async () => {
    if (selectAll) {
      // Deselect all orders
      setSelectedOrders([]);
      setSelectAll(false);
      // No toast message for deselect
    } else {
      // Select all orders across all pages
      try {
        const params = new URLSearchParams({
          search: searchQuery
        });
        
        const response = await apiRequest(`/orders/all-ids?${params}`);
        
        if (response.success) {
          setSelectedOrders(response.data.orderIds);
          setSelectAll(true);
          toast.success('All orders selected');
        } else {
          toast.error(`Failed to select all orders: ${response.message}`);
        }
      } catch (error) {
        toast.error('Failed to select all orders. Please check your connection.');
      }
    }
  };

  // Handle view order
  const handleViewOrder = async (order) => {
    try {
      const response = await apiRequest(`/orders/${order.orderid}`);
      if (response.success) {
        setSelectedOrder(response.data.order);
        setViewDialogOpen(true);
      } else {
        toast.error('Failed to fetch order details');
      }
    } catch (error) {
      toast.error('Failed to fetch order details');
    }
  };

  // Handle delete order
  const handleDeleteOrder = (order) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  // Confirm delete order
  const confirmDeleteOrder = async () => {
    try {
      const response = await apiRequest(`/orders/${orderToDelete.orderid}`, {
        method: 'DELETE'
      });

      if (response.success) {
        toast.success('Order deleted successfully');
        setDeleteDialogOpen(false);
        setOrderToDelete(null);
        fetchOrders();
      } else {
        toast.error(response.message || 'Failed to delete order');
      }
    } catch (error) {
      // console.error('Error deleting order:', error);
      toast.error('Failed to delete order');
    }
  };

  // Handle export selected orders to PDF - Generate individual PDFs using enhanced templates
  const handleExportSelectedPDF = async () => {
    if (selectedOrders.length === 0) {
      toast.warning('Please select orders to export');
      return;
    }

    try {
      // Generate individual PDFs for each selected order using enhanced templates
      for (const orderId of selectedOrders) {
        const response = await apiRequest(`/orders/${orderId}`);
        
        if (response.success) {
          await generateEnhancedOrderPDF(response.data.order);
          // Add small delay between downloads for better UX
          await new Promise(resolve => setTimeout(resolve, 200));
        } else {
          toast.error(`Failed to fetch order ${orderId}`);
        }
      }
      toast.success(`${selectedOrders.length} PDFs generated successfully`);
    } catch (error) {
      console.error('Enhanced PDF Error:', error);
      toast.error(`Enhanced PDF Error: ${error.message}`);
    }
  };

  // Handle export selected orders to CSV
  const handleExportSelectedCSV = async () => {
    if (selectedOrders.length === 0) {
      toast.warning('Please select orders to export');
      return;
    }

    try {
      const response = await apiRequest('/orders/export/selected', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: selectedOrders })
      });
      
      if (response.success) {
        // Convert to CSV format
        const csvContent = convertToCSV(response.data.orders);
        
        // Create professional filename with timestamp
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
        const filename = `EverOn_Energies_Orders_Export_${timestamp}_${selectedOrders.length}_Orders.csv`;
        
        // Create and download CSV file
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Show simple success message
        toast.success('Report exported successfully');
      } else {
        toast.error('Failed to export selected orders');
      }
    } catch (error) {
      console.error('Error exporting selected orders:', error);
      toast.error('Failed to export selected orders');
    }
  };

  // Handle export selected orders to Word document using enhanced templates
  const handleExportSelectedWord = async () => {
    if (selectedOrders.length === 0) {
      toast.warning('Please select orders to export');
      return;
    }

    try {
      // Generate individual Word docs for each selected order using enhanced templates
      for (const orderId of selectedOrders) {
        const response = await apiRequest(`/orders/${orderId}`);
        
        if (response.success) {
          await generateEnhancedOrderWord(response.data.order);
          // Add small delay between downloads for better UX
          await new Promise(resolve => setTimeout(resolve, 200));
        } else {
          toast.error(`Failed to fetch order ${orderId}`);
        }
      }
      toast.success(`${selectedOrders.length} enhanced Word documents generated successfully`);
    } catch (error) {
      console.error('Enhanced Word Error:', error);
      toast.error(`Enhanced Word Error: ${error.message}`);
    }
  };

  // Generate enhanced individual order PDF using client-side generation
  const generateEnhancedOrderPDF = async (orderData) => {
    try {
      // Use client-side enhanced PDF generation directly
      generateIndividualOrderPDF(orderData);
    } catch (error) {
      console.error('Enhanced PDF generation error:', error);
      toast.error(`Enhanced PDF Error: ${error.message}`);
    }
  };

  // Generate enhanced individual order Word document using server-side template service
  const generateEnhancedOrderWord = async (orderData) => {
    try {
      // Call server-side Word generation API
      const response = await apiRequest('/orders/generate-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          orderData,
          style: 'modern' // Can be made configurable later
        })
      });

      if (response.success) {
        // Create download link for the Word document
        const timestamp = new Date().toISOString().split('T')[0];
        const orderRef = (orderData.orderreference || 'Order').replace(/\//g, '-');
        const filename = `Enhanced_${orderRef}_${timestamp}.docx`;
        
        // Convert base64 to blob and download
        const byteCharacters = atob(response.data.wordBuffer);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        throw new Error(response.message || 'Failed to generate enhanced Word document');
      }
    } catch (error) {
      console.error('Enhanced Word generation error:', error);
      // Fallback to original Word generation
      generateIndividualOrderWord(orderData);
    }
  };

  // Generate individual order Word document
  const generateIndividualOrderWord = (order) => {
    try {
      const sections = [];
      
      // Order header
      sections.push(
        new Paragraph({
          text: `Order: ${order.orderreference || 'N/A'}`,
          size: 24,
          bold: true,
          spacing: { after: 100 }
        })
      );

      // Order info
      sections.push(
        new Paragraph({
          text: `Date: ${formatDate(order.createdat)}`,
          size: 20,
          spacing: { after: 50 }
        })
      );

      sections.push(
        new Paragraph({
          text: `Dealer: ${order.dealer_name || 'N/A'}`,
          size: 20,
          spacing: { after: 50 }
        })
      );

      sections.push(
        new Paragraph({
          text: `Items Count: ${order.item_count || 0}`,
          size: 20,
          spacing: { after: 200 }
        })
      );

      // Products table
      if (order.items && Array.isArray(order.items) && order.items.length > 0) {
        const tableRows = [
          new DocxTableRow({
            children: [
              new DocxTableCell({
                width: { size: 35, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: 'Product Name', bold: true })],
                shading: { fill: 'E85D2E', color: 'FFFFFF' }
              }),
              new DocxTableCell({
                width: { size: 12, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: 'Quantity', bold: true })],
                shading: { fill: 'E85D2E', color: 'FFFFFF' }
              }),
              new DocxTableCell({
                width: { size: 18, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: 'Unit Price', bold: true })],
                shading: { fill: 'E85D2E', color: 'FFFFFF' }
              }),
              new DocxTableCell({
                width: { size: 10, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: 'GST', bold: true })],
                shading: { fill: 'E85D2E', color: 'FFFFFF' }
              }),
              new DocxTableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: 'Amount', bold: true })],
                shading: { fill: 'E85D2E', color: 'FFFFFF' }
              })
            ]
          })
        ];

        // Add product rows
        let subtotal = 0;
        order.items.forEach((item) => {
          const unitPrice = item.sellingprice || item.price || 0;
          const amount = item.linetotal || (item.quantity || 0) * unitPrice;
          subtotal += amount;
          
          tableRows.push(
            new DocxTableRow({
              children: [
                new DocxTableCell({
                  width: { size: 35, type: WidthType.PERCENTAGE },
                  children: [new Paragraph(item.product_name || 'N/A')]
                }),
                new DocxTableCell({
                  width: { size: 12, type: WidthType.PERCENTAGE },
                  children: [new Paragraph((item.quantity || 0).toString())]
                }),
                new DocxTableCell({
                  width: { size: 18, type: WidthType.PERCENTAGE },
                  children: [new Paragraph(formatPrice(unitPrice))]
                }),
                new DocxTableCell({
                  width: { size: 10, type: WidthType.PERCENTAGE },
                  children: [new Paragraph(`${parseFloat(item.gst_percentage) || 0}%`)]
                }),
                new DocxTableCell({
                  width: { size: 25, type: WidthType.PERCENTAGE },
                  children: [new Paragraph(formatPrice(amount))]
                })
              ]
            })
          );
        });

        // Add totals row
        tableRows.push(
          new DocxTableRow({
            children: [
              new DocxTableCell({
                columnSpan: 4,
                children: [new Paragraph({ text: 'Total:', bold: true, alignment: AlignmentType.RIGHT })]
              }),
              new DocxTableCell({
                width: { size: 25, type: WidthType.PERCENTAGE },
                children: [new Paragraph({ text: formatPrice(order.total || subtotal), bold: true })],
                shading: { fill: 'FFF8F0' }
              })
            ]
          })
        );

        sections.push(
          new DocxTable({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
              left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
              insideVertical: { style: BorderStyle.SINGLE, size: 1, color: '000000' }
            }
          })
        );
      }

      // Create document for this single order
      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({
                text: 'EVERON ENERGIES',
                size: 32,
                bold: true,
                alignment: AlignmentType.CENTER,
                spacing: { after: 100 }
              }),
              new Paragraph({
                text: 'Order Export Report',
                size: 24,
                alignment: AlignmentType.CENTER,
                spacing: { after: 200 }
              }),
              ...sections
            ]
          }
        ]
      });

      // Generate and download
      Packer.toBlob(doc).then((blob) => {
        const timestamp = new Date().toISOString().split('T')[0];
        const orderRef = (order.orderreference || 'Order').replace(/\//g, '-');
        const filename = `${orderRef}_${timestamp}.docx`;
        saveAs(blob, filename);
      });
    } catch (error) {
      console.error('Word Error:', error);
      toast.error(`Word Error: ${error.message}`);
    }
  };

  // Generate individual order PDF with enhanced modern design and comprehensive discount details
  const generateIndividualOrderPDF = (orderData) => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    const contentWidth = pageWidth - (margin * 2);
    let yPos = 20;
    
    // Enhanced color palette
    const primaryColor = [232, 93, 46];      // Orange
    const secondaryColor = [41, 128, 185];   // Blue
    const successColor = [39, 174, 96];      // Green
    const dangerColor = [231, 76, 60];       // Red
    const lightBg = [255, 248, 240];         // Light orange
    const cardBg = [248, 249, 250];          // Light gray
    const textGray = [44, 62, 80];           // Dark gray
    const lightGray = [149, 165, 166];       // Light gray
    
    // Helper function to format price for PDF (clean format with Rs)
    const formatPriceForPDF = (price) => {
      if (!price) return 'Rs 0.00';
      const num = parseFloat(price);
      if (isNaN(num)) return 'Rs 0.00';
      return 'Rs ' + num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    
    // Helper function to truncate text with better width calculation
    const truncateText = (text, maxWidth, fontSize) => {
      if (!text) return '';
      doc.setFontSize(fontSize);
      const textWidth = doc.getStringUnitWidth(text) * fontSize / doc.internal.scaleFactor;
      
      if (textWidth <= maxWidth) return text;
      
      let truncated = text;
      while (truncated.length > 0 && doc.getStringUnitWidth(truncated) * fontSize / doc.internal.scaleFactor > maxWidth - 3) {
        truncated = truncated.slice(0, -1);
      }
      return truncated.trim() + '...';
    };

    // Helper function to add decorative elements
    const addDecorativeElements = () => {
      // Top right corner decoration
      doc.setFillColor(...primaryColor);
      doc.circle(pageWidth - 10, 10, 3, 'F');
      doc.setFillColor(...secondaryColor);
      doc.circle(pageWidth - 20, 8, 2, 'F');
      
      // Bottom left corner decoration
      doc.setFillColor(...primaryColor);
      doc.circle(10, pageHeight - 10, 2, 'F');
      doc.setFillColor(...successColor);
      doc.circle(20, pageHeight - 8, 1.5, 'F');
    };
    
    // Modern header with white background
    doc.setFillColor(255, 255, 255); // White background
    doc.rect(0, 0, pageWidth, 45, 'F');
    
    // Gradient effect simulation with light gray tones
    for (let i = 0; i < 5; i++) {
      const grayValue = 250 - (i * 5);
      doc.setFillColor(grayValue, grayValue, grayValue);
      doc.rect(0, 35 + i, pageWidth, 1, 'F');
    }
    
    // Main header bar (keep orange accent)
    doc.setFillColor(...primaryColor);
    doc.rect(0, 40, pageWidth, 8, 'F');
    
    // Company logo area with orange text
    doc.setTextColor(...primaryColor); // Orange text
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('EVERON ENERGIES', margin, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 100, 100); // Gray text for tagline
    doc.text('Order Management & Export System', margin, 33);
    
    // Document type badge
    doc.setFillColor(...secondaryColor);
    doc.roundedRect(pageWidth - 60, 15, 45, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDER INVOICE', pageWidth - 37.5, 22, { align: 'center' });
    
    addDecorativeElements();
    yPos = 58;
    
    // Enhanced order header with modern card design
    doc.setFillColor(...cardBg);
    doc.roundedRect(margin, yPos, contentWidth, 35, 3, 3, 'F');
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, yPos, contentWidth, 35, 3, 3);
    
    // Order title with icon-like element
    doc.setFillColor(...primaryColor);
    doc.circle(margin + 8, yPos + 12, 4, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    // Center the hash both vertically and horizontally in the circle
    doc.text('#', margin + 8, yPos + 14, { align: 'center' });
    
    doc.setTextColor(...textGray);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Order: ${orderData.orderreference || 'N/A'}`, margin + 18, yPos + 14);
    
    // Order metadata in modern layout
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...lightGray);
    
    const createdDate = formatDate(orderData.createdat);
    doc.text(`Generated: ${createdDate}`, margin + 18, yPos + 22);
    doc.text(`Status: Active`, margin + 18, yPos + 28);
    doc.text(`Document ID: ${orderData.orderid || 'N/A'}`, pageWidth - margin - 5, yPos + 22, { align: 'right' });
    doc.text(`Export Date: ${new Date().toLocaleDateString('en-IN')}`, pageWidth - margin - 5, yPos + 28, { align: 'right' });
    
    yPos += 45;
    
    // Enhanced company info cards
    const cardHeight = 25;
    const cardSpacing = 5;
    const cardWidth = (contentWidth - cardSpacing) / 2;
    
    // Dealer information card
    doc.setFillColor(...lightBg);
    doc.roundedRect(margin, yPos, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin, yPos, cardWidth, cardHeight, 2, 2);
    
    doc.setTextColor(...primaryColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('DEALER INFORMATION', margin + 4, yPos + 7);
    
    doc.setTextColor(...textGray);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(`Name: ${orderData.dealer_name || 'N/A'}`, margin + 4, yPos + 13);
    doc.text(`Email: ${orderData.dealer_email || 'N/A'}`, margin + 4, yPos + 18);
    
    // Order summary card
    doc.setFillColor(...lightBg);
    doc.roundedRect(margin + cardWidth + cardSpacing, yPos, cardWidth, cardHeight, 2, 2, 'F');
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(0.3);
    doc.roundedRect(margin + cardWidth + cardSpacing, yPos, cardWidth, cardHeight, 2, 2);
    
    doc.setTextColor(...primaryColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDER SUMMARY', margin + cardWidth + cardSpacing + 4, yPos + 7);
    
    doc.setTextColor(...textGray);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    // Fix items count - use actual items array length if item_count is 0 or missing
    const itemsCount = orderData.item_count || (orderData.items ? orderData.items.length : 0);
    doc.text(`Items: ${itemsCount}`, margin + cardWidth + cardSpacing + 4, yPos + 13);
    doc.text(`Total: ${formatPriceForPDF(orderData.total || 0)}`, margin + cardWidth + cardSpacing + 4, yPos + 18);
    
    yPos += cardHeight + 15;
    
    // Enhanced products section with modern table design
    if (orderData.items && Array.isArray(orderData.items) && orderData.items.length > 0) {
      doc.setTextColor(...textGray);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Order Items & Details', margin, yPos);
      yPos += 10;
      
      // Modern table header with enhanced design
      doc.setFillColor(...primaryColor);
      doc.roundedRect(margin, yPos, contentWidth, 10, 2, 2, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Product Name', margin + 3, yPos + 6);
      doc.text('Qty', margin + contentWidth * 0.50, yPos + 6);
      doc.text('Unit Price', margin + contentWidth * 0.60, yPos + 6);
      doc.text('Discount', margin + contentWidth * 0.72, yPos + 6);
      doc.text('GST', margin + contentWidth * 0.82, yPos + 6);
      doc.text('Amount', pageWidth - margin - 3, yPos + 6, { align: 'right' });
      
      yPos += 12;
      
      // Enhanced products list with discount details
      let subtotal = 0;
      let totalItemDiscounts = 0;
      
      orderData.items.forEach((item, index) => {
        if (yPos > pageHeight - 50) {
          doc.addPage();
          addDecorativeElements();
          yPos = margin + 10;
        }
        
        // Alternating row colors with modern design
        if (index % 2 === 0) {
          doc.setFillColor(252, 252, 252);
          doc.roundedRect(margin, yPos - 2, contentWidth, 12, 1, 1, 'F');
        }
        
        // Add subtle border for each row
        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.1);
        doc.line(margin, yPos + 8, pageWidth - margin, yPos + 8);
        
        doc.setTextColor(...textGray);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        
        // Product name with better truncation
        const productName = item.product_name || 'N/A';
        const maxProductWidth = contentWidth * 0.45;
        const truncatedProduct = truncateText(productName, maxProductWidth, 8);
        doc.text(truncatedProduct, margin + 3, yPos + 5);
        
        // Quantity with better alignment
        const qty = (item.quantity || 0).toString();
        doc.text(qty, margin + contentWidth * 0.50, yPos + 5);
        
        // Unit price with proper field mapping
        const unitPrice = item.sellingprice || item.price || 0;
        const price = formatPriceForPDF(unitPrice);
        doc.text(price, margin + contentWidth * 0.60, yPos + 5);
        
        // Item discount
        const itemDiscount = item.discountamount || 0;
        if (itemDiscount > 0) {
          doc.setTextColor(...dangerColor);
          doc.setFont('helvetica', 'bold');
          doc.text(`-${formatPriceForPDF(itemDiscount)}`, margin + contentWidth * 0.72, yPos + 5);
          totalItemDiscounts += itemDiscount;
        } else {
          doc.setTextColor(...lightGray);
          doc.setFont('helvetica', 'normal');
          doc.text('Rs 0.00', margin + contentWidth * 0.72, yPos + 5);
        }
        
        // GST percentage (new feature)
        const gstPercentage = parseFloat(item.gst_percentage) || 0;
        doc.setTextColor(255, 143, 0); // Orange color for GST
        doc.setFont('helvetica', 'bold');
        doc.text(`${gstPercentage}%`, margin + contentWidth * 0.82, yPos + 5);
        
        // Line total calculation
        const lineSubtotal = (item.quantity || 0) * unitPrice;
        const lineTotal = lineSubtotal - itemDiscount;
        
        doc.setTextColor(...primaryColor);
        doc.setFont('helvetica', 'bold');
        doc.text(formatPriceForPDF(lineTotal), pageWidth - margin - 3, yPos + 5, { align: 'right' });
        
        subtotal += lineSubtotal;
        yPos += 12;
      });
      
      yPos += 8;
      
      // Enhanced totals section with comprehensive discount breakdown
      doc.setDrawColor(...primaryColor);
      doc.setLineWidth(0.5);
      doc.line(margin, yPos, pageWidth - margin, yPos);
      yPos += 8;
      
      // Subtotal
      doc.setTextColor(...textGray);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('Subtotal (Before Discounts):', margin, yPos);
      doc.setTextColor(...textGray);
      doc.setFont('helvetica', 'bold');
      doc.text(formatPriceForPDF(subtotal), pageWidth - margin - 3, yPos, { align: 'right' });
      yPos += 8;
      
      // Calculate total discounts
      if (totalItemDiscounts > 0) {
        doc.setTextColor(...successColor);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('Total Discounts:', margin, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(`-${formatPriceForPDF(totalItemDiscounts)}`, pageWidth - margin - 3, yPos, { align: 'right' });
        yPos += 8;
      }
      
      // Calculate and display total GST
      let totalGST = 0;
      orderData.items.forEach(item => {
        const gstPercentage = parseFloat(item.gst_percentage) || 0;
        const unitPrice = item.sellingprice || item.price || 0;
        const quantity = item.quantity || 0;
        const itemDiscount = item.discountamount || 0;
        const lineTotal = (quantity * unitPrice) - itemDiscount;
        const itemGST = (lineTotal * gstPercentage) / 100;
        totalGST += itemGST;
      });
      
      if (totalGST > 0) {
        doc.setTextColor(255, 143, 0); // Orange color for GST
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('Total GST:', margin, yPos);
        doc.setFont('helvetica', 'bold');
        doc.text(`+${formatPriceForPDF(totalGST)}`, pageWidth - margin - 3, yPos, { align: 'right' });
        yPos += 8;
      }
      
      // Grand total with enhanced styling
      doc.setFillColor(...primaryColor);
      doc.roundedRect(margin, yPos, contentWidth, 15, 3, 3, 'F');
      
      // Add subtle shadow effect
      doc.setFillColor(0, 0, 0, 0.1);
      doc.roundedRect(margin + 1, yPos + 1, contentWidth, 15, 3, 3, 'F');
      doc.setFillColor(...primaryColor);
      doc.roundedRect(margin, yPos, contentWidth, 15, 3, 3, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('GRAND TOTAL', margin + 6, yPos + 9);
      
      // Add currency symbol with special styling
      doc.setFontSize(14);
      const grandTotalAmount = orderData.total || (subtotal - totalItemDiscounts + totalGST);
      doc.text(formatPriceForPDF(grandTotalAmount), pageWidth - margin - 6, yPos + 10, { align: 'right' });
      
      yPos += 20;
    }
    
    // Enhanced footer with modern design
    const footerY = pageHeight - 25;
    
    // Footer separator with gradient effect
    doc.setDrawColor(...primaryColor);
    doc.setLineWidth(1);
    doc.line(margin, footerY, pageWidth - margin, footerY);
    
    // Footer content in modern layout
    doc.setFillColor(248, 249, 250);
    doc.rect(0, footerY + 2, pageWidth, 23, 'F');
    
    doc.setTextColor(...lightGray);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('This document was automatically generated by EverOn Energies Order Management System', pageWidth / 2, footerY + 8, { align: 'center' });
    
    // Footer info row - center the copyright text
    doc.setFontSize(7);
    doc.text('© 2026 EverOn Energies - All Rights Reserved', pageWidth / 2, footerY + 15, { align: 'center' });
    
    // Document security watermark
    doc.setTextColor(240, 240, 240);
    doc.setFontSize(6);
    doc.text('CONFIDENTIAL BUSINESS DOCUMENT', pageWidth / 2, footerY + 20, { align: 'center' });
    
    // Save PDF with clean filename (removed "Enhanced")
    const timestamp = new Date().toISOString().split('T')[0];
    const orderRef = (orderData.orderreference || 'Order').replace(/\//g, '-');
    const filename = `Invoice_${orderRef}_${timestamp}.pdf`;
    doc.save(filename);
  };

  // Generate simple PDF report
  const generateSimplePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    
    // Colors
    const primaryColor = [232, 93, 46];
    
    // Header
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('EVERON ENERGIES', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.text('Orders Export Report', pageWidth / 2, 30, { align: 'center' });
    
    // Report info
    doc.setTextColor(51, 51, 51);
    doc.setFontSize(14);
    doc.text('Selected Orders Report', pageWidth / 2, 55, { align: 'center' });
    
    doc.setFontSize(10);
    const reportDate = new Date().toLocaleDateString('en-IN');
    doc.text(`Generated on: ${reportDate}`, pageWidth / 2, 65, { align: 'center' });
    doc.text(`Total Selected Orders: ${selectedOrders.length}`, pageWidth / 2, 72, { align: 'center' });
    
    // Get selected orders data
    const selectedOrdersData = orders.filter(order => selectedOrders.includes(order.orderid));
    
    // Create table data
    const tableData = selectedOrdersData.map(order => [
      order.orderreference || 'N/A',
      formatDate(order.createdat),
      order.dealer_name || 'N/A',
      formatPrice(order.total),
      `${order.item_count} items`
    ]);
    
    // Create table
    doc.autoTable({
      startY: 85,
      head: [['Order Reference', 'Date', 'Dealer', 'Amount', 'Items']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 9
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      },
      margin: { left: 10, right: 10 }
    });
    
    // Calculate total
    const totalAmount = selectedOrdersData.reduce((sum, order) => sum + parseFloat(order.total || 0), 0);
    
    // Add total section
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFillColor(...primaryColor);
    doc.rect(10, finalY, pageWidth - 20, 20, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL AMOUNT', 15, finalY + 8);
    doc.text(formatPrice(totalAmount), pageWidth - 15, finalY + 8, { align: 'right' });
    
    // Save PDF
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const filename = `EverOn_Energies_Orders_${timestamp}_${selectedOrders.length}_Orders.pdf`;
    
    doc.save(filename);
  };

  // Generate professional PDF report
  const generatePDF = (data) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    
    // Colors
    const primaryColor = [232, 93, 46]; // #E85D2E
    const textColor = [51, 51, 51]; // #333
    const lightGray = [245, 245, 245]; // #F5F5F5
    
    // Header Section
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, pageWidth, 40, 'F');
    
    // Company Title
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('EVERON ENERGIES', pageWidth / 2, 20, { align: 'center' });
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Professional Order Management System', pageWidth / 2, 30, { align: 'center' });
    
    // Report Title
    doc.setTextColor(...textColor);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ORDERS EXPORT REPORT', pageWidth / 2, 55, { align: 'center' });
    
    // Report Info
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    const reportDate = new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    doc.text(`Generated on: ${reportDate}`, pageWidth / 2, 65, { align: 'center' });
    
    // Summary Section
    let yPos = 85;
    doc.setFillColor(...lightGray);
    doc.rect(10, yPos, pageWidth - 20, 25, 'F');
    
    doc.setTextColor(...primaryColor);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('EXPORT SUMMARY', 15, yPos + 8);
    
    doc.setTextColor(...textColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    
    const summary = data.summary || {};
    doc.text(`Orders: ${summary.totalOrders || selectedOrders.length}`, 15, yPos + 16);
    doc.text(`Items: ${summary.totalItems || 0}`, 60, yPos + 16);
    doc.text(`Total: ₹${summary.grandTotal || '0.00'}`, 105, yPos + 16);
    
    yPos += 35;
    
    // Simple Orders Table
    const tableData = [];
    
    // Extract order data from the response
    if (data.orders && Array.isArray(data.orders)) {
      data.orders.forEach(order => {
        if (order.Field && order.Field.includes('ORD-')) {
          tableData.push([
            order.Field || 'N/A',
            order.Value || 'N/A',
            order.Details || 'N/A',
            order.Amount || 'N/A',
            order.Notes || 'N/A'
          ]);
        }
      });
    }
    
    // If no structured data, create simple table
    if (tableData.length === 0) {
      for (let i = 0; i < selectedOrders.length; i++) {
        tableData.push([
          `Order ${i + 1}`,
          new Date().toLocaleDateString('en-IN'),
          'Selected Order',
          '₹0.00',
          '1 item'
        ]);
      }
    }
    
    // Create table
    doc.autoTable({
      startY: yPos,
      head: [['Order Reference', 'Date', 'Dealer', 'Amount', 'Items']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: primaryColor,
        textColor: [255, 255, 255],
        fontSize: 10,
        fontStyle: 'bold'
      },
      bodyStyles: {
        fontSize: 9,
        textColor: textColor
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      },
      margin: { left: 10, right: 10 }
    });
    
    // Add footer
    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFillColor(...primaryColor);
    doc.rect(10, finalY, pageWidth - 20, 20, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL ORDERS EXPORTED', 15, finalY + 8);
    doc.text(`${selectedOrders.length}`, pageWidth - 15, finalY + 8, { align: 'right' });
    
    // Generate filename and save
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const filename = `EverOn_Energies_Orders_Report_${timestamp}_${selectedOrders.length}_Orders.pdf`;
    
    doc.save(filename);
  };

  // Convert data to CSV format with enhanced formatting
  const convertToCSV = (data) => {
    if (data.length === 0) return '';
    
    const headers = Object.keys(data[0]);
    const csvHeaders = headers.join(',');
    
    const csvRows = data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Handle different data types and escape properly
        if (value === null || value === undefined) {
          return '';
        }
        
        const stringValue = String(value);
        
        // Escape commas, quotes, and newlines in CSV
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n') || stringValue.includes('\r')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        
        return stringValue;
      }).join(',')
    );
    
    // Add BOM for proper Excel UTF-8 support
    const BOM = '\uFEFF';
    return BOM + [csvHeaders, ...csvRows].join('\n');
  };

  // Fetch orders when component mounts or dependencies change
  useEffect(() => {
    fetchOrders();
  }, [currentPage, searchQuery]);

  // Check select all state when selected orders change
  useEffect(() => {
    if (selectedOrders.length > 0) {
      checkSelectAllState();
    }
  }, [selectedOrders, searchQuery]);

  return (
    <DashboardLayout>
      <Box sx={{ padding: { xs: '10px', sm: '15px', md: '20px' } }}>
        {/* Header */}
        <Paper sx={{ padding: { xs: '15px', sm: '20px' }, marginBottom: '20px', borderRadius: '8px' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
            {/* <img src={logo} alt="EverOn Energies" style={{ height: '40px' }} /> */}
            <Typography variant="h5" sx={{ 
              fontWeight: 'bold', 
              color: '#E85D2E',
              fontSize: { xs: '1.25rem', sm: '1.5rem' }
            }}>
              Orders Management
            </Typography>
          </Box>
          
          <Box sx={{ 
            display: 'flex', 
            gap: { xs: 1, sm: 2 }, 
            alignItems: { xs: 'stretch', sm: 'center' }, 
            flexWrap: 'wrap',
            flexDirection: { xs: 'column', sm: 'row' }
          }}>
            {/* Search */}
            <TextField
              placeholder="Search orders..."
              variant="outlined"
              size="small"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              }}
              sx={{ 
                minWidth: { xs: '100%', sm: 300 },
                flex: { xs: 1, sm: 'none' }
              }}
            />
            
            {/* Action Buttons */}
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={fetchOrders}
              sx={{ 
                color: '#E85D2E', 
                borderColor: '#E85D2E',
                fontSize: { xs: '0.75rem', sm: '0.875rem' },
                minWidth: { xs: 'auto', sm: 'auto' }
              }}
            >
              Refresh
            </Button>
            
            {selectedOrders.length > 0 && (
              <>
                <Button
                  variant="contained"
                  startIcon={<GetApp />}
                  onClick={handleExportSelectedPDF}
                  sx={{ 
                    backgroundColor: '#FF9800', 
                    '&:hover': { backgroundColor: '#F57C00' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    minWidth: { xs: 'auto', sm: 'auto' }
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Export PDF ({selectedOrders.length})
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    PDF ({selectedOrders.length})
                  </Box>
                </Button>
                
                <Button
                  variant="contained"
                  startIcon={<GetApp />}
                  onClick={handleExportSelectedCSV}
                  sx={{ 
                    backgroundColor: '#4CAF50', 
                    '&:hover': { backgroundColor: '#45a049' },
                    fontSize: { xs: '0.75rem', sm: '0.875rem' },
                    minWidth: { xs: 'auto', sm: 'auto' }
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Export CSV ({selectedOrders.length})
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    CSV ({selectedOrders.length})
                  </Box>
                </Button>
              </>
            )}
          </Box>
        </Paper>

        {/* Orders Table - Responsive Design */}
        <Paper sx={{ borderRadius: '8px', overflow: 'hidden' }}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              {/* Desktop Table View */}
              <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#E85D2E' }}>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', width: '50px' }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selectAll}
                                onChange={handleSelectAll}
                                sx={{ 
                                  color: 'white',
                                  '&.Mui-checked': { color: 'white' }
                                }}
                              />
                            }
                            label=""
                          />
                        </TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Order Reference</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Dealer</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Total Amount</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Items</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Order Date</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow key={order.orderid} hover>
                          <TableCell>
                            <Checkbox
                              checked={selectedOrders.includes(order.orderid)}
                              onChange={() => handleOrderSelect(order.orderid)}
                              sx={{ color: '#E85D2E' }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                            {order.orderreference}
                          </TableCell>
                          <TableCell>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                {order.dealer_name || 'N/A'}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {order.dealer_email || 'N/A'}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ fontWeight: 'bold' }}>
                            {formatPrice(order.total)}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={`${order.item_count} items`}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            {formatDate(order.createdat)}
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <IconButton
                                size="small"
                                onClick={() => handleViewOrder(order)}
                                sx={{ color: '#2196f3' }}
                              >
                                <Visibility />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() => handleDeleteOrder(order)}
                                sx={{ color: '#f44336' }}
                              >
                                <Delete />
                              </IconButton>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Desktop Pagination */}
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 2
                }}>
                  <Typography variant="body2" color="textSecondary">
                    Showing {orders.length} of {totalCount} orders
                  </Typography>
                  <Pagination
                    count={totalPages}
                    page={currentPage}
                    onChange={handlePageChange}
                    color="primary"
                    sx={{
                      '& .MuiPaginationItem-root.Mui-selected': {
                        backgroundColor: '#E85D2E',
                      }
                    }}
                  />
                </Box>
              </Box>

              {/* Tablet View - Horizontal Scroll */}
              <Box sx={{ display: { xs: 'none', sm: 'block', md: 'none' } }}>
                <TableContainer sx={{ overflowX: 'auto' }}>
                  <Table sx={{ minWidth: 800 }}>
                    <TableHead>
                      <TableRow sx={{ backgroundColor: '#E85D2E' }}>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', width: '50px', minWidth: '50px' }}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={selectAll}
                                onChange={handleSelectAll}
                                sx={{ 
                                  color: 'white',
                                  '&.Mui-checked': { color: 'white' }
                                }}
                              />
                            }
                            label=""
                          />
                        </TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '140px' }}>Order Reference</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '180px' }}>Dealer</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '120px' }}>Total Amount</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '80px' }}>Items</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '140px' }}>Order Date</TableCell>
                        <TableCell sx={{ color: 'white', fontWeight: 'bold', minWidth: '100px' }}>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {orders.map((order) => (
                        <TableRow key={order.orderid} hover>
                          <TableCell>
                            <Checkbox
                              checked={selectedOrders.includes(order.orderid)}
                              onChange={() => handleOrderSelect(order.orderid)}
                              sx={{ color: '#E85D2E' }}
                            />
                          </TableCell>
                          <TableCell sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                            {order.orderreference}
                          </TableCell>
                          <TableCell>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                {order.dealer_name || 'N/A'}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {order.dealer_email || 'N/A'}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell sx={{ fontWeight: 'bold' }}>
                            {formatPrice(order.total)}
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={`${order.item_count} items`}
                              size="small"
                              variant="outlined"
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                              {formatDate(order.createdat)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <IconButton
                                size="small"
                                onClick={() => handleViewOrder(order)}
                                sx={{ color: '#2196f3' }}
                              >
                                <Visibility />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() => handleDeleteOrder(order)}
                                sx={{ color: '#f44336' }}
                              >
                                <Delete />
                              </IconButton>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>

                {/* Tablet Pagination */}
                <Box sx={{ 
                  display: 'flex', 
                  justifyContent: 'space-between', 
                  alignItems: 'center', 
                  p: 2,
                  flexDirection: { xs: 'column', sm: 'row' },
                  gap: { xs: 2, sm: 0 }
                }}>
                  <Typography variant="body2" color="textSecondary" sx={{ fontSize: '0.8rem' }}>
                    Showing {orders.length} of {totalCount} orders
                  </Typography>
                  <Pagination
                    count={totalPages}
                    page={currentPage}
                    onChange={handlePageChange}
                    color="primary"
                    size="small"
                    sx={{
                      '& .MuiPaginationItem-root.Mui-selected': {
                        backgroundColor: '#E85D2E',
                      }
                    }}
                  />
                </Box>
              </Box>

              {/* Mobile Card View */}
              <Box sx={{ display: { xs: 'block', sm: 'none' } }}>
                {/* Mobile Select All */}
                <Box sx={{ 
                  p: 2, 
                  backgroundColor: '#E85D2E', 
                  display: 'flex', 
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectAll}
                        onChange={handleSelectAll}
                        sx={{ 
                          color: 'white',
                          '&.Mui-checked': { color: 'white' }
                        }}
                      />
                    }
                    label={
                      <Typography sx={{ color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>
                        Select All Orders
                      </Typography>
                    }
                  />
                  <Typography sx={{ color: 'white', fontSize: '0.8rem' }}>
                    {selectedOrders.length} selected
                  </Typography>
                </Box>

                {/* Mobile Order Cards */}
                <Box sx={{ p: 1 }}>
                  {orders.map((order) => (
                    <Card 
                      key={order.orderid} 
                      sx={{ 
                        mb: 2, 
                        border: selectedOrders.includes(order.orderid) ? '2px solid #E85D2E' : '1px solid #e0e0e0',
                        borderRadius: '8px'
                      }}
                    >
                      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                        {/* Card Header */}
                        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Checkbox
                              checked={selectedOrders.includes(order.orderid)}
                              onChange={() => handleOrderSelect(order.orderid)}
                              sx={{ color: '#E85D2E', p: 0 }}
                            />
                            <Box>
                              <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                                {order.orderreference}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {formatDate(order.createdat)}
                              </Typography>
                            </Box>
                          </Box>
                          <Box sx={{ display: 'flex', gap: 0.5 }}>
                            <IconButton
                              size="small"
                              onClick={() => handleViewOrder(order)}
                              sx={{ color: '#2196f3' }}
                            >
                              <Visibility fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteOrder(order)}
                              sx={{ color: '#f44336' }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>

                        {/* Card Content */}
                        <Grid container spacing={2}>
                          <Grid item xs={12}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="body2" color="textSecondary">Dealer:</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 'bold', textAlign: 'right' }}>
                                {order.dealer_name || 'N/A'}
                              </Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={6}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="body2" color="textSecondary">Amount:</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                                {formatPrice(order.total)}
                              </Typography>
                            </Box>
                          </Grid>
                          <Grid item xs={6}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <Typography variant="body2" color="textSecondary">Items:</Typography>
                              <Chip
                                label={`${order.item_count}`}
                                size="small"
                                variant="outlined"
                                sx={{ fontSize: '0.7rem', height: '20px' }}
                              />
                            </Box>
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>
                  ))}
                </Box>

                {/* Mobile Pagination */}
                <Box sx={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  p: 2,
                  gap: 2
                }}>
                  <Typography variant="body2" color="textSecondary" sx={{ fontSize: '0.75rem' }}>
                    Showing {orders.length} of {totalCount} orders
                  </Typography>
                  <Pagination
                    count={totalPages}
                    page={currentPage}
                    onChange={handlePageChange}
                    color="primary"
                    size="small"
                    sx={{
                      '& .MuiPaginationItem-root.Mui-selected': {
                        backgroundColor: '#E85D2E',
                      }
                    }}
                  />
                </Box>
              </Box>
            </>
          )}
        </Paper>

        {/* View Order Dialog */}
        <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
            Order Details - {selectedOrder?.orderreference}
          </DialogTitle>
          <DialogContent>
            {selectedOrder && (
              <Grid container spacing={3}>
                {/* Order Information */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" sx={{ mb: 2, color: '#E85D2E' }}>
                        Order Information
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Reference:</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {selectedOrder.orderreference}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Total Amount:</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {formatPrice(selectedOrder.total)}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Order Date:</Typography>
                          <Typography variant="body2">
                            {formatDate(selectedOrder.createdat)}
                          </Typography>
                        </Box>
                        {selectedOrder.specialnotes && (
                          <Box>
                            <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
                              Special Notes:
                            </Typography>
                            <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                              {selectedOrder.specialnotes}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Dealer Information */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" sx={{ mb: 2, color: '#2196f3' }}>
                        Dealer Information
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Name:</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {selectedOrder.dealer_name || 'N/A'}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Username:</Typography>
                          <Typography variant="body2">
                            {selectedOrder.dealer_username || 'N/A'}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Email:</Typography>
                          <Typography variant="body2">
                            {selectedOrder.dealer_email || 'N/A'}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Order Items */}
                <Grid item xs={12}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" sx={{ mb: 2, color: '#E85D2E' }}>
                        Order Items
                      </Typography>
                      {selectedOrder.items && selectedOrder.items.length > 0 ? (
                        <TableContainer>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Product</TableCell>
                                <TableCell>Category</TableCell>
                                <TableCell align="center">Quantity</TableCell>
                                <TableCell align="right">Unit Price</TableCell>
                                <TableCell align="center">GST</TableCell>
                                <TableCell align="right">Line Total</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {selectedOrder.items.map((item, index) => (
                                <TableRow key={index}>
                                  <TableCell>{item.product_name || 'N/A'}</TableCell>
                                  <TableCell>{item.category_name || 'N/A'}</TableCell>
                                  <TableCell align="center">{item.quantity}</TableCell>
                                  <TableCell align="right">{formatPrice(item.sellingprice)}</TableCell>
                                  <TableCell align="center" sx={{ color: '#ff8f00', fontWeight: 'bold' }}>
                                    {item.gst_percentage || 0}%
                                  </TableCell>
                                  <TableCell align="right">{formatPrice(item.linetotal)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      ) : (
                        <Typography variant="body2" color="textSecondary">
                          No items found for this order.
                        </Typography>
                      )}
                    </CardContent>
                  </Card>
                </Grid>

                {/* Financial Summary */}
                <Grid item xs={12} md={6}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" sx={{ mb: 2, color: '#E85D2E' }}>
                        Financial Summary
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="textSecondary">Subtotal:</Typography>
                          <Typography variant="body2">
                            {formatPrice(selectedOrder.subtotal || 0)}
                          </Typography>
                        </Box>
                        {selectedOrder.totaldiscount > 0 && (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="body2" sx={{ color: '#4CAF50' }}>Discount:</Typography>
                            <Typography variant="body2" sx={{ color: '#4CAF50' }}>
                              -{formatPrice(selectedOrder.totaldiscount)}
                            </Typography>
                          </Box>
                        )}
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" sx={{ color: '#ff8f00' }}>Total GST:</Typography>
                          <Typography variant="body2" sx={{ color: '#ff8f00', fontWeight: 'bold' }}>
                            +{formatPrice(selectedOrder.total_gst || 0)}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', pt: 1, borderTop: '1px solid #e0e0e0' }}>
                          <Typography variant="body1" sx={{ fontWeight: 'bold' }}>Final Total:</Typography>
                          <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#E85D2E' }}>
                            {formatPrice(selectedOrder.total)}
                          </Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Confirm Delete</DialogTitle>
          <DialogContent>
            <Typography>
              Are you sure you want to delete order "{orderToDelete?.orderreference}"? 
              This action cannot be undone.
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button onClick={confirmDeleteOrder} variant="contained" color="error">
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </DashboardLayout>
  );
};

export default Orders;