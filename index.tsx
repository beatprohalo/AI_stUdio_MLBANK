import React from 'react';
import ReactDOM from 'react-dom/client';
import Root from './Root';
import './src/index.css';

console.log('Starting AI Music Studio with all enhancements...');

const rootElement = document.getElementById('root');
if (!rootElement) {
  console.error("Could not find root element to mount to");
  throw new Error("Could not find root element to mount to");
}

console.log('Root element found:', rootElement);

try {
  const root = ReactDOM.createRoot(rootElement);
  console.log('React root created');
  
  root.render(
    <React.StrictMode>
      <Root />
    </React.StrictMode>
  );
  console.log('App rendered successfully with all enhancements');
} catch (error) {
  console.error('Error rendering app:', error);
}