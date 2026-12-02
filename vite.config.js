import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vite 配置
// base：部署到 GitHub Pages 时站点位于 https://<用户名>.github.io/vueshop/，
// 所以构建产物（以及用 vite preview 预览构建产物时）的资源路径必须带上仓库名前缀；
// 本地开发（npm run dev）仍使用根路径 "/"。
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/vueshop/' : '/',
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
  // Vitest 单元测试配置：jsdom 提供 window / localStorage 等浏览器环境
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.spec.js'],
  },
}))
