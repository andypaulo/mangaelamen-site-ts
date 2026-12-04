import { defineConfig } from 'vite';
import { resolve } from 'path';
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // 1. Mudamos a raiz para a pasta frontend geral
  root: './src/frontend', 
plugins: [
    tailwindcss(),
  ],
  
  server: {
    port: 5173,
    open: '/pages/homepage/index.html', 
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  build: {
    outDir: '../dist-front',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'src/frontend/pages/homepage/index.html'),
        vitrine: resolve(__dirname, 'src/frontend/pages/vitrine/index.html'),
        details: resolve(__dirname, 'src/frontend/pages/details/details.html'),
        cart: resolve(__dirname, 'src/frontend/pages/cart/cart.html'),
        orders: resolve(__dirname, 'src/frontend/pages/orders/orders.html'),
        login: resolve(__dirname, 'src/frontend/pages/login/login.html'),
        profile: resolve(__dirname, 'src/frontend/pages/profile/profile.html'),
        admin: resolve(__dirname, 'src/frontend/pages/admin/admin.html'),
        adminOrders: resolve(__dirname, 'src/frontend/pages/admin/orders.html'),
        adminReviews: resolve(__dirname, 'src/frontend/pages/admin/reviews.html'),
        adminProductCreate: resolve(__dirname, 'src/frontend/pages/admin/product/create.html'),
        adminProductEdit: resolve(__dirname, 'src/frontend/pages/admin/product/edit.html'),
      }
    }
  }
});