/**
 * 线上补测：结算页守卫、仅在线模式下接口失败与重试
 * 地址都写成 '#/...' 的相对形式，会拼在 baseURL（https://…/vueshop/）后面
 */
import { test, expect } from '@playwright/test'
import { join } from 'node:path'

/** 截图：设置了 LIVE_SHOT_DIR 时存到该目录，否则存到本次测试的输出目录；同时附在测试报告里 */
async function shot(page, testInfo, name) {
  const dir = process.env.LIVE_SHOT_DIR
  const path = dir ? join(dir, `${name}.png`) : testInfo.outputPath(`${name}.png`)
  await page.screenshot({ path })
  await testInfo.attach(name, { path, contentType: 'image/png' })
}

const productCards = (page) => page.locator('.product-card:not(.is-compact)')

test('LV01 购物车为空时直接访问 /#/checkout：跳转到 /#/cart 并提示', async ({ page }, testInfo) => {
  await page.goto('./#/checkout') // 全新浏览器，购物车为空
  await expect(page).toHaveURL(/\/vueshop\/#\/cart$/)
  const toast = page.locator('.el-message').last()
  await expect(toast).toContainText('购物车为空，先去挑选商品吧')
  await expect(page.getByRole('heading', { name: /购物车/ }).first()).toBeVisible()
  await expect(page.getByTestId('submit-order')).toHaveCount(0) // 没有渲染结算页
  await shot(page, testInfo, '补测1_空购物车访问结算页跳转购物车')
})

test('LV02 仅在线模式：拦截商品接口出现错误卡片和"重试"，取消拦截后重试成功', async ({
  page,
}, testInfo) => {
  // 和真人操作一样：先打开页面，在页脚把数据源切换为"仅在线"（选择会保存到 LocalStorage）
  await page.goto('./#/products')
  await expect(productCards(page)).toHaveCount(12)
  await page.locator('footer select').selectOption('online')

  // 拦截商品接口后刷新页面
  const api = /dummyjson\.com\/products/
  await page.route(api, (route) => route.abort('internetdisconnected'))
  await page.reload()
  await expect(page.locator('footer select')).toHaveValue('online')
  const error = page.locator('.error-state')
  await expect(error).toContainText('数据加载失败')
  const retry = error.getByRole('button', { name: '重试' })
  await expect(retry).toBeVisible()
  await expect(productCards(page)).toHaveCount(0)
  await expect(page.locator('.offline-badge')).toHaveCount(0) // 仅在线：不降级为本地数据
  await shot(page, testInfo, '补测2a_仅在线模式接口失败显示重试')

  await page.unroute(api)
  const response = page.waitForResponse((r) => api.test(r.url()) && r.status() === 200)
  await retry.click()
  await response
  await expect(productCards(page)).toHaveCount(12)
  await expect(error).toHaveCount(0)
  // 等卡片图片加载完再截图
  await expect
    .poll(() =>
      page
        .locator('.product-card .thumb img')
        .evaluateAll((list) =>
          list.slice(0, 6).every((img) => img.complete && img.naturalWidth > 0),
        ),
    )
    .toBe(true)
  await page.mouse.move(0, 0) // 鼠标移开，避免卡片处于悬停高亮状态
  await page.waitForTimeout(800) // 卡片入场动画结束
  await shot(page, testInfo, '补测2b_取消拦截后重试加载成功')
})
