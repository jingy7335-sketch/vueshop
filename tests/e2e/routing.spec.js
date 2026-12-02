import { test, expect } from '@playwright/test'
import { cards } from './helpers'

test.describe('路由与通用交互', () => {
  test('TC24 导航跳转、当前页高亮、页面标题', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: '主导航' })
    await nav.getByRole('link', { name: '全部商品' }).click()
    await expect(page).toHaveURL(/#\/products$/)
    await expect(page).toHaveTitle('全部商品 - VueShop')
    await expect(nav.getByRole('link', { name: '全部商品' })).toHaveClass(/active/)

    await nav.getByRole('link', { name: '分类浏览' }).click()
    await expect(page).toHaveURL(/#\/category\/smartphones$/)
    await expect(nav.getByRole('link', { name: '分类浏览' })).toHaveClass(/active/)

    await nav.getByRole('link', { name: /购物车/ }).click()
    await expect(page).toHaveTitle('购物车 - VueShop')
  })

  test('TC25 不存在的路径显示 404 页面', async ({ page }) => {
    await page.goto('/#/not/exist')
    await expect(page.getByText('页面走丢了')).toBeVisible()
    await expect(page).toHaveTitle('页面不存在 - VueShop')
    await page.getByRole('link', { name: '返回首页' }).click()
    await expect(page).toHaveURL(/#\/$/)
  })

  test('TC26 切换路由时页面滚动回顶部', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
    await cards(page).nth(10).locator('.card-link').click()
    await expect(page).toHaveURL(/#\/product\/\d+/)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })
})
