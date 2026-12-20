/**
 * 线上冒烟测试配置：直接测试已部署的 GitHub Pages 站点（不启动本地服务器）
 * 运行：npm run test:live
 * 换测试地址：设置环境变量 LIVE_URL；把截图另存到某个目录：设置 LIVE_SHOT_DIR
 */
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/live',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report-live' }]],
  use: {
    // 末尾的 / 不能少：测试里用 '#/cart' 这样的相对地址
    baseURL: process.env.LIVE_URL || 'https://jingy7335-sketch.github.io/vueshop/',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    trace: 'retain-on-failure',
  },
})
