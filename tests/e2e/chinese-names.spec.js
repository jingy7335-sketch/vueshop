/**
 * 商品中文名与中文关键词搜索
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage } from './helpers'

test.describe('商品中文名', () => {
  test('TC44 卡片显示中文名，详情页同时显示英文原名', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await expect(cards(page).first().locator('.title')).toHaveText('Essence 公主睫毛膏')
    await expect(cards(page).first().locator('.title')).toHaveAttribute(
      'title',
      'Essence 公主睫毛膏（Essence Mascara Lash Princess）',
    )

    await page.goto('/#/product/123')
    await expect(page.getByTestId('detail-title')).toHaveText('苹果 iPhone 13 Pro')
    await expect(page.getByTestId('detail-title-en')).toHaveText('iPhone 13 Pro')
    await expect(page).toHaveTitle('苹果 iPhone 13 Pro - VueShop')
  })

  test('TC45 中文关键词搜索：按中文名和中文分类名匹配', async ({ page }) => {
    await page.goto('/#/search?q=手机')
    await expect(page.getByTestId('search-total')).toContainText('共找到 30 件商品')
    await expect(cards(page)).toHaveCount(30)

    // 搜索联想：输入中文品牌名
    await page.goto('/')
    await page.getByPlaceholder('搜索商品名称...').pressSequentially('香奈儿', { delay: 40 })
    const item = page.locator('.suggest-item').first()
    await expect(item).toContainText('香奈儿黑色可可香水')
    await expect(item).toContainText('Chanel Coco Noir Eau De') // 第二行显示英文原名
    await expect(item.locator('mark').first()).toHaveText('香奈儿')
    // 高亮片段和其余文字在同一行（回归：之前每个 <mark> 会单独占一行）
    const lines = await item
      .locator('.suggest-name')
      .evaluate((el) =>
        Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)),
      )
    expect(lines).toBe(1)
  })

  test('TC46 英文关键词仍走 DummyJSON 搜索接口，结果显示中文名', async ({ page }) => {
    const req = page.waitForRequest((r) => r.url().includes('/products/search?q=laptop'))
    await page.goto('/#/search?q=laptop')
    await req
    await expect(cards(page)).toHaveCount(5)
    await expect(cards(page).locator('.title').first()).toContainText(/[\u4e00-\u9fff]/)
  })

  test('TC47 离线模式下中文搜索同样可用', async ({ page }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'offline' })
    await page.goto('/#/search?q=香水')
    await expect(cards(page).first()).toBeVisible()
    await expect(page.getByTestId('offline-badge')).toBeVisible()
    expect(await cards(page).count()).toBeGreaterThanOrEqual(5)
  })
})
