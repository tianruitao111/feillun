import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// SaaS 商业化前端 · 独立部署，独立域名
// 生产域名：https://feilun.ltyfa.top
// 开发时通过 vite proxy 代理到本地后端（与内部 backend 共用同一进程，端口 5000）
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3100,
    host: '0.0.0.0',
    proxy: {
      '/api/saas': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/ws/saas-worker': {
        target: 'ws://localhost:5000',
        ws: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          vendor: ['axios', 'dayjs', 'zustand'],
        },
      },
    },
  },
})
