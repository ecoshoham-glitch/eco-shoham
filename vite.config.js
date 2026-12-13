import react from '@vitejs/plugin-react'
import path from 'path'
import { defineConfig } from 'vite'

// שרת הפיתוח בלבד: Vite לא מגיש index.html של תיקייה ב-public, ולכן
// /molecules/ נפל ל-404 של אתר ה-React. באתר החי זה מטופל ע"י
// public/_redirects (/molecules/* -> /molecules/index.html), שהשרת המקומי
// לא קורא. הכלל הזה עושה את אותו הדבר מקומית, ולא משפיע על הבנייה.
const moleculesDirIndex = () => ({
  name: 'molecules-dir-index',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [pathname, query] = (req.url || '').split('?');
      if (pathname === '/molecules' || pathname === '/molecules/') {
        req.url = '/molecules/index.html' + (query ? '?' + query : '');
      }
      next();
    });
  },
});

export default defineConfig({
  logLevel: 'info',
  plugins: [moleculesDirIndex(), react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor chunks for better caching
          if (id.includes('node_modules')) {
            if (id.includes('@radix-ui')) {
              return 'radix-ui';
            }
            if (id.includes('framer-motion')) {
              return 'framer-motion';
            }
            if (id.includes('react-router-dom')) {
              return 'react-router';
            }
            if (id.includes('recharts') || id.includes('react-leaflet') || id.includes('three')) {
              return 'optional-libs';
            }
            return 'vendor';
          }
        }
      }
    }
  }
});
