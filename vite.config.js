import { fileURLToPath, URL } from 'node:url'
import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

/**
 * 图片镜像清单插件：把 public/mock-images/manifest.json 作为模块 'virtual:mock-image-manifest' 提供给代码。
 * public 目录里的文件不能被 JS 直接 import（Vite 规定），所以在这里读出来，构建时打包进 JS
 * （约 32KB，gzip 后约 4KB），首屏渲染时就知道哪些图片有本站副本。
 * 清单由 npm run mock:images 生成；不存在时返回空清单，图片全部走 CDN。
 */
function mockImageManifest() {
  const id = 'virtual:mock-image-manifest'
  const file = fileURLToPath(new URL('./public/mock-images/manifest.json', import.meta.url))
  return {
    name: 'vueshop-mock-image-manifest',
    resolveId: (source) => (source === id ? '\0' + id : null),
    load(resolved) {
      if (resolved !== '\0' + id) return null
      const files = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).files : []
      if (!files.length) this.warn('没有找到图片镜像清单，图片将全部从 CDN 加载')
      return `export default ${JSON.stringify(files)}`
    },
  }
}

// Vite 配置
// base：部署到 GitHub Pages 时站点位于 https://<用户名>.github.io/vueshop/，
// 所以构建产物（以及用 vite preview 预览构建产物时）的资源路径必须带上仓库名前缀；
// 本地开发（npm run dev）仍使用根路径 "/"。
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/vueshop/' : '/',
  plugins: [vue(), mockImageManifest()],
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
