/**
 * 体验优化：共享元素过渡、预览数据、最近浏览、搜索历史、已选筛选条件、价格排版、库存提示
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage } from './helpers'

test.describe('体验优化', () => {
  test('TC36 点击卡片：启动 View Transition，详情页先用预览数据渲染', async ({ page }) => {
    // 统计 startViewTransition 的调用次数
    await page.addInitScript(() => {
      window.__vt = 0
      const original = document.startViewTransition?.bind(document)
      if (original) {
        document.startViewTransition = (cb) => {
          window.__vt++
          return original(cb)
        }
      }
    })
    // 让详情接口晚 2 秒返回，验证在此之前页面已经用预览数据显示
    await page.route(/dummyjson\.com\/products\/6$/, async (route) => {
      await new Promise((r) => setTimeout(r, 2000))
      await route.continue()
    })
    await page.goto('/')
    await cards(page).nth(5).locator('.card-link').click() // 第 6 件：Calvin Klein CK One

    await expect(page.getByTestId('detail-title')).toHaveText('Calvin Klein CK One', {
      timeout: 1500,
    })
    await expect(page.locator('.desc-skeleton')).toBeVisible() // 描述还在加载
    await expect(page.locator('.detail-card .main-image')).toHaveCSS(
      'view-transition-name',
      'product-hero',
    )
    expect(await page.evaluate(() => window.__vt)).toBeGreaterThan(0)

    await expect(page.locator('.detail-card .desc')).not.toBeEmpty() // 完整详情返回后补全
    await expect(page.locator('.thumbs .thumb-btn').first()).toBeVisible()
  })

  test('TC37 最近浏览：记录看过的商品，详情页排除当前商品，刷新后保留', async ({ page }) => {
    await page.goto('/#/product/1')
    await expect(page.getByTestId('detail-title')).toHaveText('Essence Mascara Lash Princess')
    await page.goto('/#/product/6')
    await expect(page.getByTestId('detail-title')).toHaveText('Calvin Klein CK One')

    const recentOnDetail = page.getByTestId('recently-viewed')
    await expect(recentOnDetail.locator('.recent-name')).toHaveText([
      'Essence Mascara Lash Princess',
    ])

    await page.goto('/#/cart')
    await page.reload()
    await expect(page.getByTestId('recently-viewed').locator('.recent-name')).toHaveText([
      'Calvin Klein CK One',
      'Essence Mascara Lash Princess',
    ])
    await page.getByTestId('recently-viewed').getByRole('button', { name: '清空记录' }).click()
    await expect(page.getByTestId('recently-viewed')).toHaveCount(0)
  })

  test('TC38 搜索历史：搜索后记录，点击可再次搜索，可删除', async ({ page }) => {
    await page.goto('/#/search?q=laptop')
    await expect(cards(page)).toHaveCount(5)
    await page.goto('/#/search?q=phone')
    await expect(cards(page)).toHaveCount(23)
    await page.goto('/#/cart')

    const box = page.getByPlaceholder('搜索商品名称...')
    await box.click()
    const history = page.getByTestId('search-history')
    await expect(history.locator('.chip-text')).toHaveText(['phone', 'laptop']) // 最新的在前
    await history.getByRole('button', { name: 'laptop', exact: true }).click()
    await expect(page).toHaveURL(/#\/search\?q=laptop/)

    // 在搜索结果页，输入框里是当前关键词；清空后才显示搜索历史
    await page.getByPlaceholder('搜索商品名称...').click()
    await page.getByPlaceholder('搜索商品名称...').fill('')
    await page.getByRole('button', { name: '删除搜索记录 phone' }).click()
    await expect(history.locator('.chip-text')).toHaveText(['laptop'])
  })

  test('TC39 已选筛选条件：显示分类与价格标签，可单独移除', async ({ page }) => {
    await page.goto('/#/search?q=phone')
    await expect(cards(page)).toHaveCount(23)
    await page.getByRole('button', { name: /^智能手机/ }).click()
    await page.getByLabel('最低价格').fill('300')
    await page.getByRole('button', { name: '确定' }).click()

    const chips = page.getByTestId('active-filters')
    await expect(chips.locator('.filter-chip')).toHaveText(['智能手机', '¥300 以上'])
    await chips.getByRole('button', { name: '移除筛选条件 智能手机' }).click()
    await expect(chips.locator('.filter-chip')).toHaveText(['¥300 以上'])
    await chips.getByRole('button', { name: '移除筛选条件 ¥300 以上' }).click()
    await expect(chips).toHaveCount(0)
    await expect(cards(page)).toHaveCount(23)
  })

  test('TC40 价格小数缩小显示，库存紧张的商品显示"仅剩 n 件"', async ({ page }) => {
    await seedStorage(page, {})
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    const price = cards(page).first().locator('.price-text')
    await expect(price.locator('.int')).toHaveText('9')
    await expect(price.locator('.dec')).toHaveText('.99')
    // 第 9 件商品库存为 4
    await expect(page.getByTestId('product-9').locator('.low-stock')).toHaveText('仅剩 4 件')
  })
})
