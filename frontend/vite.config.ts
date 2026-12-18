import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // `npm run dev` talks to the running compose stack through its nginx (the backend port is not published).
    proxy: { '/api': 'http://localhost:8088' },
  },
})
