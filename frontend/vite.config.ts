import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Target modern browsers for smaller bundles
    target: 'es2020',

    // Enable minification (default is true)
    minify: 'esbuild',

    // Disable source maps in production
    sourcemap: false,

    // Chunk splitting strategy
    rollupOptions: {
      output: {
        manualChunks: {
          // Core React runtime - rarely changes, long cache
          'react-vendor': ['react', 'react-dom'],
          // Firebase SDK - changes with upgrades
          'firebase-vendor': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          // Markdown rendering - relatively large
          'markdown-vendor': ['react-markdown', 'react-syntax-highlighter', 'remark-gfm'],
        },
      },
    },

    // Increase warning threshold
    chunkSizeWarningLimit: 500,
  },
});
