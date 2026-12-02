import { test, expect } from '@playwright/test'
import { cards, seedStorage } from './helpers'

/** 模拟断网：所有发往 dummyjson.com 的请求（接口 + 图片）都直接失败 */
async function goOffline(page) {
  await page.route(/dummyjson\.com/, (route) => route.abort('internetdisconnected'))
}

test.describe('容错与离线降级', () => {
  test('TC27 自动模式下断网：自动降级为本地数据，并提示"当前为离线演示数据"', async ({ page }) => {
    await goOffline(page)
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await expect(page.getByTestId('offline-badge')).toContainText('当前为离线演示数据')
    // 离线时同样能搜索、看详情
    await page.goto('/#/search?q=phone')
    await expect(cards(page)).toHaveCount(23)
    await page.goto('/#/product/1')
    await expect(page.getByTestId('detail-title')).toHaveText('Essence Mascara Lash Princess')
  })

  test('TC28 仅在线模式下断网：显示错误卡片，恢复网络后点"重试"成功', async ({ page }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'online' })
    await goOffline(page)
    await page.goto('/')
    const error = page.locator('.error-state')
    await expect(error).toContainText('网络连接失败')
    await page.unroute(/dummyjson\.com/)
    await error.getByRole('button', { name: '重试' }).click()
    await expect(cards(page)).toHaveCount(12)
    await expect(page.getByTestId('offline-badge')).toHaveCount(0)
  })

  test('TC29 离线模式开关：不发出任何网络请求，数据全部来自本地', async ({ page }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'offline' })
    const apiCalls = []
    page.on('request', (r) => {
      if (r.url().startsWith('https://dummyjson.com/')) apiCalls.push(r.url())
    })
    await page.goto('/#/products')
    await expect(cards(page)).toHaveCount(12)
    await expect(page.getByTestId('offline-badge')).toBeVisible()
    await expect(page.getByTestId('data-mode')).toHaveValue('offline')
    expect(apiCalls).toEqual([])
  })
})
