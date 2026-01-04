import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Suppress ResizeObserver warnings (common in development)
const resizeObserverErrorHandler = (e) => {
  if (e.message === 'ResizeObserver loop completed with undelivered notifications.') {
    e.stopImmediatePropagation();
    return false;
  }
};

window.addEventListener('error', resizeObserverErrorHandler);

// Suppress browser extension errors
window.addEventListener('error', (event) => {
  if (event.message && event.message.includes('message channel closed')) {
    event.preventDefault();
    return false;
  }
});

// Suppress unhandled promise rejections from browser extensions
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message && 
      event.reason.message.includes('message channel closed')) {
    event.preventDefault();
    return false;
  }
});

// Suppress console errors for expected API validation failures
const originalConsoleError = console.error;
console.error = (...args) => {
  const message = args.join(' ');
  
  // Suppress ResizeObserver warnings
  if (message.includes('ResizeObserver loop completed with undelivered notifications')) {
    return;
  }
  
  // Suppress fetch errors for auth endpoints with 4xx status codes (expected validation errors)
  if ((message.includes('/api/auth/') || message.includes('/auth/')) && 
      (message.includes('400') || message.includes('401') || message.includes('403') || 
       message.includes('Bad Request') || message.includes('Unauthorized') || message.includes('Forbidden'))) {
    return; // Don't log these expected validation errors
  }
  
  // Log all other errors normally
  originalConsoleError.apply(console, args);
};

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
