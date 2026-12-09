import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Builds the React Native app for the browser with react-native-web, into the
 * agent server's public/app folder, where its Blade page loads it.
 */
export default defineConfig({
  base: '/app/',
  plugins: [react()],
  resolve: {
    alias: { 'react-native': 'react-native-web' },
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js', '.json'],
  },
  define: {
    __DEV__: 'false',
    global: 'globalThis',
  },
  optimizeDeps: {
    esbuildOptions: { resolveExtensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.js'] },
  },
  build: {
    outDir: '../public/app',
    emptyOutDir: true,
    manifest: 'manifest.json',
    rollupOptions: { input: 'web/main.tsx' },
  },
});
