/**
 * 第二轮验收 P1：面向用户的文案、首页高分好物、库存加满后禁用、页面不左右跳动
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage, sampleCart } from './helpers'

test.describe('P1 首页', () => {
  test('TC57 高分好物区块：6 件来自 6 个不同分类、单行展示、链接到全部商品；分类标签叫"全部"', async ({
    page,
  }) => {
    // 第三轮：一次取全部商品的精简字段，在前端按分类选品（规则见 utils/pickTopByCategory.js）
    const res = page.waitForResponse((r) => {
      const url = new URL(r.url())
      return (
        url.pathname === '/products' &&
        url.searchParams.get('limit') === '0' &&
        url.searchParams.get('select') === 'id,title,price,rating,thumbnail,category,stock'
      )
    })
    await page.goto('/')
    const all = (await (await res).json()).products
    const section = page.getByTestId('top-rated')
    await expect(section).toContainText('各分类评分最高的好物')
    const compactCards = section.locator('.product-card.is-compact')
    await expect(compactCards).toHaveCount(6)
    // 单行：6 张卡片的顶部位置相同（用 offsetTop，不受卡片入场动画的位移影响）
    const tops = await compactCards.evaluateAll((list) => list.map((el) => el.offsetTop))
    expect(new Set(tops).size).toBe(1)
    // 6 件来自 6 个不同分类，且评分从高到低
    const ids = await compactCards.evaluateAll((list) =>
      list.map((el) => Number(el.dataset.testid.replace('product-', ''))),
    )
    const picked = ids.map((id) => all.find((p) => p.id === id))
    expect(new Set(picked.map((p) => p.category)).size).toBe(6)
    expect(picked.some((p) => p.category === 'groceries')).toBe(false) // 生鲜食品不参与
    const ratings = picked.map((p) => p.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => b - a))

    await expect(page.locator('.banner')).toContainText('件在售商品')
    await expect(page.getByRole('heading', { name: '全部商品', level: 2 })).toBeVisible()
    await expect(page.locator('.category-tabs .pill').first()).toHaveText('全部')
    await expect(cards(page)).toHaveCount(12) // 原有列表和"加载更多"保留

    await section.getByRole('link', { name: /查看全部商品/ }).click()
    await expect(page).toHaveURL(/#\/products\?sort=rating-desc$/)
  })
})

test.describe('P1 库存上限', () => {
  test('TC58 购物车里已加满库存：详情页按钮置灰显示"已达库存上限"，数量禁用；卡片快捷加购也禁用', async ({
    page,
  }) => {
    await page.goto('/#/product/102') // 库存 1 件
    await expect(page.getByTestId('detail-stock')).toContainText('库存 1 件')
    const button = page.getByTestId('add-to-cart')
    await expect(button).toBeEnabled()
    await button.click()

    await expect(button).toBeDisabled()
    await expect(button).toHaveText('已达库存上限')
    const stepper = page.locator('.detail-card .step-input')
    await expect(stepper).toBeDisabled()
    await expect(stepper).toHaveValue('0')

    await page.goto('/#/category/mobile-accessories')
    const quickAdd = page.getByTestId('product-102').getByTestId('quick-add')
    await expect(quickAdd).toBeDisabled()
    await expect(quickAdd).toHaveAttribute('title', '已达库存上限')
  })
})

test.describe('P1 文案与布局', () => {
  test('TC59 切换页面时 Logo 的 x 坐标不变（滚动条位置始终预留）', async ({ page }) => {
    await seedStorage(page, { 'vueshop:cart': [sampleCart[0]] })
    const logoX = async () => (await page.locator('.logo').first().boundingBox()).x
    await page.goto('/#/product/1') // 长页面，有滚动条
    await expect(page.getByTestId('detail-title')).toBeVisible()
    const x1 = await logoX()
    await page.goto('/#/checkout') // 较短页面
    await expect(page.getByTestId('submit-order')).toBeVisible()
    const x2 = await logoX()
    await page.goto('/#/not-found-page') // 很短的页面，没有滚动条
    await expect(page.getByText('页面走丢了')).toBeVisible()
    const x3 = await logoX()
    expect(x2).toBe(x1)
    expect(x3).toBe(x1)
    await expect(page.locator('html')).toHaveCSS('scrollbar-gutter', 'stable')
  })

  test('TC60 页面上不出现开发信息', async ({ page }) => {
    // 自动模式下接口失败 → 降级提示
    await page.route(/^https:\/\/dummyjson\.com\//, (route) => route.abort('failed'))
    await page.goto('/')
    await expect(page.getByTestId('offline-badge')).toHaveText(
      '当前为离线演示数据（网络不可用时自动启用）',
    )
    await page.unroute(/^https:\/\/dummyjson\.com\//)

    await page.goto('/#/product/99999')
    await expect(page.locator('.empty-state')).toContainText('该商品不存在或已下架')
    await expect(page.locator('main')).not.toContainText('99999')
  })
})
