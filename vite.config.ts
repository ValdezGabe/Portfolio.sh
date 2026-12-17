import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Local dev: forward /api to the Azure Functions host (`npm run dev:api`).
    proxy: { '/api': 'http://localhost:7071' },
  },
  build: {
    target: 'es2022',
  },
})
