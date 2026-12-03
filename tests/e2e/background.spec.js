/**
 * 动态背景：横幅极光、全站柔光点阵、卡片鼠标聚光，以及"减少动态效果"兼容
 */
import { test, expect } from '@playwright/test'
import { cards } from './helpers'

const animationName = (locator) => locator.evaluate((el) => getComputedStyle(el).animationName)

test.describe('动态背景', () => {
  test('TC41 横幅极光与全站柔光在播放动画，背景层不挡住点击', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    expect(await animationName(page.locator('.banner .aurora-1'))).not.toBe('none')
    expect(await animationName(page.locator('.ambient-bg .glow-blue'))).not.toBe('none')
    await expect(page.locator('.ambient-bg')).toHaveCSS('pointer-events', 'none')
    // 背景层垫在内容下面：点击卡片仍然能进入详情页
    await cards(page).first().locator('.card-link').click()
    await expect(page).toHaveURL(/#\/product\/1$/)
  })

  test('TC42 鼠标移到商品卡片上，边框沿鼠标位置发光', async ({ page }) => {
    await page.goto('/')
    const card = cards(page).nth(1)
    await expect(card).toBeVisible()
    const box = await card.boundingBox()
    await page.mouse.move(box.x + 30, box.y + 20)
    await page.mouse.move(box.x + box.width - 30, box.y + 20, { steps: 5 })
    // --spot-x 是鼠标相对卡片左边的距离（可能带小数像素）
    await expect
      .poll(async () =>
        Number.parseFloat(await card.evaluate((el) => el.style.getPropertyValue('--spot-x'))),
      )
      .toBeCloseTo(box.width - 30, 0)
    await expect
      .poll(() => card.evaluate((el) => getComputedStyle(el, '::after').opacity))
      .toBe('1')
  })
})

test.describe('动态背景（系统开启"减少动态效果"）', () => {
  test.use({ reducedMotion: 'reduce' })

  test('TC43 极光与柔光保持静止', async ({ page }) => {
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    expect(await animationName(page.locator('.banner .aurora-1'))).toBe('none')
    expect(await animationName(page.locator('.ambient-bg .glow-blue'))).toBe('none')
  })
})
