import { test, expect } from '@playwright/test'
import { cards } from './helpers'

test.describe('收藏夹', () => {
  test('TC23 卡片与详情页收藏，收藏夹页显示，刷新后保留，可取消', async ({ page }) => {
    await page.goto('/')
    const first = cards(page).first()
    await first.hover()
    await first.getByRole('button', { name: '收藏' }).click()

    await page.goto('/#/product/6')
    await page.locator('.detail-card').getByRole('button', { name: '收藏' }).click()
    await expect(
      page.locator('.detail-card').getByRole('button', { name: '取消收藏' }),
    ).toBeVisible()

    await page.goto('/#/favorites')
    await expect(cards(page)).toHaveCount(2)
    await page.reload()
    await expect(cards(page)).toHaveCount(2)
    await expect(cards(page).first()).toContainText('Calvin Klein CK One') // 最新收藏排在前面

    await cards(page).first().hover()
    await cards(page).first().getByRole('button', { name: '取消收藏' }).click()
    await expect(cards(page)).toHaveCount(1)
  })
})
