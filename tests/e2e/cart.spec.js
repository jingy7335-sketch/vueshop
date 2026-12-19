import { test, expect } from '@playwright/test'
import { seedStorage, sampleCart, toast } from './helpers'

test.describe('购物车', () => {
  test.beforeEach(async ({ page }) => {
    await seedStorage(page, { 'vueshop:cart': sampleCart })
  })

  test('TC16 显示购物车明细与合计（按分计算）', async ({ page }) => {
    await page.goto('/#/cart')
    await expect(page.locator('.cart-row')).toHaveCount(2)
    await expect(page.getByTestId('cart-total-count')).toHaveText('共 3 件商品')
    // 9.99 × 2 + 49.99 = 69.97
    await expect(page.getByTestId('cart-total-price')).toContainText('69.97')
    await expect(page.getByTestId('cart-count')).toHaveText('(3)') // 顶栏显示总件数
  })

  test('TC17 修改数量后合计实时更新，刷新页面后仍然保留', async ({ page }) => {
    await page.goto('/#/cart')
    const row = page.getByTestId('cart-row-6')
    await row.getByRole('button', { name: '增加数量' }).click()
    await row.getByRole('button', { name: '增加数量' }).click()
    await expect(page.getByTestId('cart-total-count')).toHaveText('共 5 件商品')
    await expect(page.getByTestId('cart-total-price')).toContainText('169.95')

    await page.reload()
    await expect(page.getByTestId('cart-row-6').locator('.step-input')).toHaveValue('3')
    await expect(page.getByTestId('cart-total-price')).toContainText('169.95')
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('vueshop:cart')))
    expect(saved.find((i) => i.id === 6).quantity).toBe(3)
  })

  test('TC18 数量减到 0 时二次确认，取消则保留，确定则删除', async ({ page }) => {
    await page.goto('/#/cart')
    const row = page.getByTestId('cart-row-6')
    await row.getByRole('button', { name: '减少数量' }).click()
    const dialog = page.locator('.el-message-box')
    await expect(dialog).toContainText('确定要把「Calvin Klein CK One 香水」从购物车中删除吗')
    await dialog.getByRole('button', { name: '取消' }).click()
    await expect(row).toBeVisible()

    await row.getByRole('button', { name: '减少数量' }).click()
    await dialog.getByRole('button', { name: '确定' }).click()
    await expect(page.getByTestId('cart-row-6')).toHaveCount(0)
    await expect(page.getByTestId('cart-count')).toHaveText('(2)')
  })

  test('TC19 删除商品与清空购物车', async ({ page }) => {
    await page.goto('/#/cart')
    await page.getByTestId('cart-row-1').getByRole('button', { name: '删除' }).click()
    await expect(toast(page)).toContainText('已删除')
    await expect(page.locator('.cart-row')).toHaveCount(1)
    await page.getByRole('button', { name: '清空购物车' }).click()
    await page.locator('.el-message-box').getByRole('button', { name: '确定' }).click()
    await expect(page.getByText('购物车还是空的')).toBeVisible()
  })
})
