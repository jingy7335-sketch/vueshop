/**
 * 回归测试：debug 过程中发现并修复的问题，防止以后再次出现
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage } from './helpers'

test.describe('回归测试', () => {
  test('TC30 从详情页返回列表：保留分类、加载更多进度和滚动位置，不重新请求', async ({ page }) => {
    await page.goto('/#/?cat=kitchen-accessories')
    await expect(cards(page)).toHaveCount(12)
    await page.getByTestId('load-more').click()
    await expect(cards(page)).toHaveCount(24)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    // 注意：Playwright 的 click() 可能先把元素滚动到可见区域，所以要记录"点击那一刻"的滚动位置
    await page.evaluate(() =>
      document.addEventListener('click', () => (window.__clickY = window.scrollY), {
        capture: true,
        once: true,
      }),
    )
    await cards(page).nth(17).locator('.card-link').click()
    const y = await page.evaluate(() => window.__clickY)
    await expect(page.getByTestId('detail-title')).toBeVisible()
    const requests = []
    page.on('request', (r) => r.url().includes('dummyjson.com/products') && requests.push(r.url()))
    await page.goBack()

    await expect(cards(page)).toHaveCount(24)
    await expect(page.locator('.pill.active')).toHaveText('厨房用品')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y)
    expect(requests).toEqual([])
  })

  test('TC31 页码超出范围时自动跳到最后一页', async ({ page }) => {
    await page.goto('/#/products?page=99')
    await expect(page).toHaveURL(/page=17/)
    await expect(page.locator('.pager-btn.active')).toHaveText('17')
  })

  test('TC32 不存在的分类显示"分类不存在"', async ({ page }) => {
    await page.goto('/#/category/not-a-category')
    await expect(page.getByText('分类不存在')).toBeVisible()
  })

  test('TC33 购物车数量输入框清空后回车：恢复原数量，不弹删除确认', async ({ page }) => {
    await seedStorage(page, {
      'vueshop:cart': [
        {
          id: 6,
          title: 'CK One',
          price: 49.99,
          thumbnail: '',
          category: 'fragrances',
          stock: 29,
          quantity: 3,
        },
      ],
    })
    await page.goto('/#/cart')
    const input = page.locator('.cart-row .step-input')
    await input.fill('')
    await input.press('Enter')
    await expect(input).toHaveValue('3')
    await expect(page.locator('.el-message-box')).toHaveCount(0)
  })

  test('TC34 中文输入法组字时，↑↓ 键不被搜索联想拦截', async ({ page }) => {
    await page.goto('/')
    const box = page.getByPlaceholder('搜索商品名称...')
    await box.pressSequentially('watch', { delay: 40 })
    await expect(page.locator('.suggest-item').first()).toBeVisible()
    const prevented = await box.evaluate((el) => {
      const e = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
      el.dispatchEvent(e)
      return e.defaultPrevented
    })
    expect(prevented).toBe(false)
    await expect(page.locator('.suggest-item.active')).toHaveCount(0)
  })

  test('TC35 分类列表加载失败：显示提示，点"重试"后恢复', async ({ page }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'online' })
    await page.route(/\/products\/categories/, (r) => r.abort('failed'))
    await page.goto('/')
    await expect(page.locator('.category-tabs')).toContainText('分类加载失败')
    await page.unroute(/\/products\/categories/)
    await page.locator('.category-tabs').getByRole('button', { name: '重试' }).click()
    await expect(page.getByRole('button', { name: '美妆', exact: true })).toBeVisible()
  })

  test('TC48 直接打开带分类的首页时横幅仍显示商品总数；页面切换后搜索下拉框收起', async ({
    page,
  }) => {
    await page.goto('/#/?cat=laptops')
    await expect(page.locator('.banner .stat strong').first()).toHaveText('194')

    const box = page.getByPlaceholder('搜索商品名称...')
    await box.pressSequentially('iphone', { delay: 40 })
    await expect(page.locator('.suggest-panel')).toBeVisible()
    // 输入框仍有焦点时通过浏览器地址切换页面，下拉框也应收起
    await page.evaluate(() => (window.location.hash = '#/products'))
    await expect(page).toHaveURL(/#\/products$/)
    await expect(page.locator('.suggest-panel')).toHaveCount(0)
  })
})
