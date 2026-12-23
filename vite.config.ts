import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5160,
    strictPort: true,
    proxy: {
      '/api': {
        target: process.env.RIWAYA_LOCAL_API_TARGET ?? loadEnv(mode, process.cwd(), 'RIWAYA_').RIWAYA_LOCAL_API_TARGET ?? 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // Keep automatic splitting at route boundaries. Forced vendor groups pulled
  // chart-only dependencies into the first request for public pages.
}))
