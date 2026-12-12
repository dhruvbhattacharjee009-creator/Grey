import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GREY is deployed at the domain root on Vercel.
  // Keep this as "/" so built JS/CSS assets resolve correctly there.
  base: '/',
})
