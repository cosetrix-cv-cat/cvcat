import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// html2canvas y jspdf (≈1 MB) se importan con `import()` dinámico desde
// CVPreview al exportar, así que Rollup los separa solos en chunks
// diferidos. Aquí sólo agrupamos las dependencias que sí van en el
// arranque (React y Supabase) para cachearlas aparte.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-supabase': ['@supabase/supabase-js']
        },
        assetFileNames: 'assets/[name].[hash][extname]',
        chunkFileNames: 'assets/[name].[hash].js',
        entryFileNames: 'assets/[name].[hash].js'
      }
    }
  },
  server: {
    headers: {
      'Service-Worker-Allowed': '/'
    }
  }
})
