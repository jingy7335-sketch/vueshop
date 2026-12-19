/**
 * 第二轮验收 P2：细节打磨
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage, sampleCart, toast } from './helpers'

test.describe('P2 细节', () => {
  test('TC61 价格区间填反时自动对调，并提示调整后的区间', async ({ page }) => {
    await page.goto('/#/category/smartphones')
    await expect(cards(page)).toHaveCount(16)
    await page.getByLabel('最低价格').fill('500')
    await page.getByLabel('最高价格').fill('100')
    await page.getByRole('button', { name: '确定' }).click()
    await expect(toast(page)).toContainText('已自动调整为 ¥100 – ¥500')
    await expect(page.getByLabel('最低价格')).toHaveValue('100')
    await expect(page.getByLabel('最高价格')).toHaveValue('500')
  })

  test('TC62 卡片上的收藏和加购按钮不用悬停也能看到', async ({ page }) => {
    await page.goto('/')
    const card = cards(page).first()
    await expect(card).toBeVisible()
    await page.mouse.move(0, 0)
    for (const button of [
      card.getByTestId('quick-add'),
      card.getByRole('button', { name: '收藏' }),
    ]) {
      await expect(button).toBeVisible()
      await expect(button).toHaveCSS('opacity', '1')
    }
  })

  test('TC63 手机宽度下收藏图标不压住商品标题', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto('/')
    await expect(cards(page).first()).toBeVisible()
    for (let i = 0; i < 4; i++) {
      const card = cards(page).nth(i)
      const title = await card.locator('.title').boundingBox()
      const fav = await card.locator('.fav').boundingBox()
      const overlaps =
        title.x < fav.x + fav.width &&
        fav.x < title.x + title.width &&
        title.y < fav.y + fav.height &&
        fav.y < title.y + title.height
      // 标题的文字区域（去掉右侧内边距）不能伸到收藏按钮下面
      const textRight = await card
        .locator('.title')
        .evaluate(
          (el) => el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).paddingRight),
        )
      expect(overlaps ? textRight <= fav.x : true).toBe(true)
    }
  })

  test('TC64 同类推荐每行排满：只剩 4 件同类商品时显示 3 件', async ({ page }) => {
    await page.goto('/#/product/14') // 家具分类共 5 件，除去当前商品剩 4 件
    await expect(page.locator('.related .product-card')).toHaveCount(3)
  })

  test('TC65 购物车页"最近浏览"复用横版商品卡片（紧凑样式）', async ({ page }) => {
    await page.goto('/#/product/1')
    await expect(page.getByTestId('detail-title')).toBeVisible()
    await page.goto('/#/cart')
    const recent = page.getByTestId('recently-viewed')
    await expect(recent.locator('.product-card.is-compact')).toHaveCount(1)
    await expect(recent.locator('.product-card .thumb-wrap + .info')).toHaveCount(1) // 左图右文
  })

  test('TC66 提示弹窗出现在顶栏下方', async ({ page }) => {
    await seedStorage(page, { 'vueshop:cart': sampleCart })
    await page.goto('/#/checkout')
    await page.getByTestId('submit-order').click() // 不填表单直接提交 → 弹出提示
    const header = await page.locator('.app-header').boundingBox()
    // 提示有从上往下滑入的动画，等位置稳定后再量
    const bottom = header.y + header.height
    await expect
      .poll(async () => Math.round((await toast(page).boundingBox()).y))
      .toBeGreaterThanOrEqual(Math.round(bottom))
    expect((await toast(page).boundingBox()).y).toBeLessThanOrEqual(bottom + 8)
  })
})
