import { test, expect } from '@playwright/test'
import { cards } from './helpers'

test.describe('首页与商品列表', () => {
  test('TC01 首页加载 12 张商品卡片，包含图片、标题、分类评分、价格', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '发现你喜欢的好物' })).toBeVisible()
    await expect(cards(page)).toHaveCount(12)
    const first = cards(page).first()
    // 第三轮起：本站有镜像的图片优先用本站地址（utils/image.js）
    await expect(first.locator('img')).toHaveAttribute('src', /\/mock-images\/product-images\//)
    await expect(first.locator('.title')).not.toBeEmpty()
    await expect(first.locator('.meta')).toContainText('评分')
    await expect(first.locator('.price-text')).toContainText('¥')
  })

  test('TC02 点击"加载更多"追加下一页（skip=12）', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    const req = page.waitForRequest(
      (r) => r.url().includes('/products?') && r.url().includes('skip=12'),
    )
    await page.getByTestId('load-more').click()
    await req
    await expect(cards(page)).toHaveCount(24)
    await expect(page.getByText('已显示 24 / 194 件商品')).toBeVisible()
  })

  test('TC03 分类标签筛选：展开更多分类后选择"智能手机"', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /更多分类/ }).click()
    await page.getByRole('button', { name: '智能手机', exact: true }).click()
    await expect(page).toHaveURL(/cat=smartphones/)
    await expect(page.getByRole('button', { name: '智能手机', exact: true })).toHaveClass(/active/)
    await expect(cards(page)).toHaveCount(12)
    await expect(cards(page).locator('.meta').first()).toContainText('智能手机')
  })

  test('TC04 全部商品页分页与价格排序', async ({ page }) => {
    await page.goto('/#/products')
    await expect(cards(page)).toHaveCount(12)
    await page.getByRole('button', { name: '2', exact: true }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(page.locator('.pager-btn.active')).toHaveText('2')

    await page.getByRole('radio', { name: '价格从低到高' }).click()
    await expect(page).toHaveURL(/sort=price-asc/)
    await expect(cards(page)).toHaveCount(12)
    const texts = await page.locator('.product-card .price-text').allInnerTexts()
    const prices = texts.map((t) => Number(t.replace(/[^\d.]/g, '')))
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })
})
