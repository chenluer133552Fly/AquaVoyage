import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
  optimizeDeps: {
    include: ['react', 'react-dom/client', '@react-three/fiber', 'three', 'lucide-react', 'zustand'],
  },
  server: { host: '127.0.0.1', port: 5181 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'three-core'
          if (id.includes('/three/build/three.module')) return 'three-renderer'
          if (id.includes('/node_modules/react') || id.includes('/@react-three/fiber/'))
            return 'react-runtime'
        },
      },
    },
  },
})
