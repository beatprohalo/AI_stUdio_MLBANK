import React from 'react';
import { EnhancedApp } from './EnhancedApp';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './contexts/ToastContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastContainer } from './components/ToastContainer';
import { registerServiceWorker } from './services/serviceWorkerRegistration';

// Register service worker for offline support
if (process.env.NODE_ENV === 'production') {
  registerServiceWorker();
}

const Root: React.FC = () => {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <EnhancedApp />
          <ToastContainer />
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
};

export default Root;
