import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    https: {
      key: fs.readFileSync(path.resolve(__dirname, '../cv_server/key.pem')),
      cert: fs.readFileSync(path.resolve(__dirname, '../cv_server/cert.pem')),
    },
    host: 'localhost',
    port: 5173,
  },
})
