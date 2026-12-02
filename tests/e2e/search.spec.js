import { test, expect } from '@playwright/test'
import { cards, cardPrices, toast } from './helpers'

test.describe('搜索与分类', () => {
  test('TC05 搜索框输入关键词回车，跳转到搜索结果页', async ({ page }) => {
    await page.goto('/')
    const input = page.getByPlaceholder('搜索商品名称...')
    await input.fill('phone')
    await input.press('Enter')
    await expect(page).toHaveURL(/#\/search\?q=phone/)
    await expect(page.getByRole('heading', { name: '搜索结果：phone' })).toBeVisible()
    await expect(page.getByTestId('search-total')).toContainText('共找到 23 件商品')
    await expect(cards(page)).toHaveCount(23)
  })

  test('TC06 输入时出现防抖联想，点击联想项进入详情', async ({ page }) => {
    await page.goto('/')
    await page.getByPlaceholder('搜索商品名称...').pressSequentially('iphone', { delay: 40 })
    const item = page.locator('.suggest-item').first()
    await expect(item).toBeVisible()
    // 标题中命中的关键词会被高亮
    await expect(page.locator('.suggest-item mark').first()).toHaveText(/iphone/i)
    await item.click()
    await expect(page).toHaveURL(/#\/product\/\d+/)
  })

  test('TC07 关键词为空时提示', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '搜索', exact: true }).click()
    await expect(toast(page)).toContainText('请输入要搜索的商品名称')
  })

  test('TC08 无结果时显示空状态和"返回首页"', async ({ page }) => {
    await page.goto('/#/search?q=zzzzqq')
    await expect(page.getByTestId('search-empty')).toBeVisible()
    await expect(page.getByText('没有找到与“zzzzqq”相关的商品')).toBeVisible()
    await page.getByRole('link', { name: '返回首页' }).last().click()
    await expect(page).toHaveURL(/#\/$/)
  })

  test('TC09 搜索结果按分类筛选、按价格区间筛选', async ({ page }) => {
    await page.goto('/#/search?q=phone')
    await expect(cards(page)).toHaveCount(23)
    await page.getByRole('button', { name: /^手机配件/ }).click()
    await expect(cards(page)).toHaveCount(7)
    await page.getByRole('button', { name: /^全部商品/ }).click()

    await page.getByLabel('最低价格').fill('100')
    await page.getByLabel('最高价格').fill('500')
    await page.getByRole('button', { name: '确定' }).click()
    const prices = await cardPrices(page)
    expect(prices.length).toBeGreaterThan(0)
    expect(prices.every((p) => p >= 100 && p <= 500)).toBe(true)
  })

  test('TC10 分类浏览页：调用分类列表与按分类获取接口', async ({ page }) => {
    const catReq = page.waitForRequest((r) => r.url().endsWith('/products/categories'))
    const listReq = page.waitForRequest((r) => r.url().includes('/products/category/laptops'))
    await page.goto('/#/category/laptops')
    await catReq
    await listReq
    await expect(page.getByRole('heading', { name: '笔记本电脑' })).toBeVisible()
    await expect(cards(page)).toHaveCount(5)
    await page.getByRole('button', { name: '平板电脑', exact: true }).click()
    await expect(page).toHaveURL(/#\/category\/tablets/)
    await expect(cards(page)).toHaveCount(3)
  })
})
