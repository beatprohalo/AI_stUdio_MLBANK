import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
    dedupe: ['react', 'react-dom'],
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  base: './', // Important for Electron
  define: {
    // Provide global for better compatibility but don't override process
    'global': 'globalThis',
  },
  optimizeDeps: {
    // Optimize dependencies to prevent module resolution issues
    include: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
    exclude: ['@google/genai'],
    esbuildOptions: {
      // Don't inject process shims
      define: {
        global: 'globalThis'
      }
    },
    force: true
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    strictPort: true, // Don't try other ports
    fs: {
      // Allow serving files from one level up to the project root
      allow: ['..']
    },
    // Proxy to bypass CORS for LM Studio / Ollama
    proxy: {
      '/api/lm-studio': {
        target: 'http://192.168.1.68:1234',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/lm-studio/, ''),
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Sending Request:', req.method, req.url);
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('Received Response:', proxyRes.statusCode, req.url);
          });
        },
      },
    },
  },
  esbuild: {
    // Remove console logs in production
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
});
