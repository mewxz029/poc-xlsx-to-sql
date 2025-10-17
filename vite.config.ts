import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  },
  server: {
    host: '0.0.0.0', // Listen on all network interfaces (required for Docker)
    port: 5173,
    strictPort: true,
    watch: {
      usePolling: true // Enable polling for file changes in Docker
    }
  }
})
