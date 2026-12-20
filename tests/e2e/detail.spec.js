import { test, expect } from '@playwright/test'
import { toast } from './helpers'

test.describe('商品详情', () => {
  test('TC11 根据路由参数 id 请求详情，展示图片、描述、价格、评分、库存', async ({ page }) => {
    const req = page.waitForRequest((r) => /\/products\/6$/.test(r.url()))
    await page.goto('/#/product/6')
    await req
    await expect(page.getByTestId('detail-title')).toHaveText('Calvin Klein CK One 香水')
    const card = page.locator('.detail-card')
    await expect(card.locator('.main-image img')).toHaveAttribute(
      'src',
      /\/mock-images\/product-images\//,
    )
    await expect(card.locator('.desc')).not.toBeEmpty()
    await expect(card.locator('.price-text')).toContainText('49.99')
    await expect(card).toContainText('评分')
    await expect(page.getByTestId('detail-stock')).toContainText('库存')
    // 面包屑：首页 / 香水 / 商品详情
    await expect(page.locator('.breadcrumb .crumb')).toHaveText(['首页', '香水', '商品详情'])
    await expect(page).toHaveTitle('Calvin Klein CK One 香水 - VueShop')
  })

  test('TC12 缩略图切换大图', async ({ page }) => {
    await page.goto('/#/product/6')
    const main = page.locator('.main-image img')
    const before = await main.getAttribute('src')
    await page.getByRole('button', { name: '查看第 2 张图片' }).click()
    await expect(main).not.toHaveAttribute('src', before)
  })

  test('TC13 加入购物车：提示成功，导航角标数量增加', async ({ page }) => {
    await page.goto('/#/product/6')
    await expect(page.getByTestId('cart-count')).toHaveText('(0)')
    await page.getByRole('button', { name: '增加数量' }).click()
    await page.getByTestId('add-to-cart').click()
    await expect(toast(page)).toContainText('已加入购物车 × 2')
    await expect(page.getByTestId('cart-count')).toHaveText('(2)') // 顶栏显示总件数
  })

  test('TC14 购买数量不能超过库存', async ({ page }) => {
    // 直接在数量输入框输入超过库存的数字，应被自动修正为库存上限
    await page.goto('/#/product/6')
    const stockText = await page.getByTestId('detail-stock').innerText()
    const stock = Number(stockText.match(/\d+/)[0])
    const input = page.locator('.detail-card .step-input')
    await input.fill('9999')
    await input.press('Enter')
    await expect(input).toHaveValue(String(stock))
    await expect(toast(page)).toContainText(`库存仅剩 ${stock} 件`)
  })

  test('TC15 不存在的商品显示"商品不存在"', async ({ page }) => {
    await page.goto('/#/product/99999')
    await expect(page.getByText('商品不存在或已下架')).toBeVisible()
  })
})
