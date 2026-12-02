/**
 * Playwright 端到端测试配置
 * 直接使用本机已安装的 Chrome（channel: 'chrome'），不需要额外下载浏览器
 * 运行：npm run test:e2e（会自动启动 npm run dev）
 */
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 40_000,
  expect: { timeout: 10_000 },
  workers: 2,
  retries: 1, // 线上接口偶尔慢，失败自动重试一次
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
