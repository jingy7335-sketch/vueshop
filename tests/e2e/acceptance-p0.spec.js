/**
 * 第二轮验收 P0：离线图片、中文详情文字、数量口径、撤销删除、结算页状态
 */
import { test, expect } from '@playwright/test'
import { cards, seedStorage, sampleCart, toast } from './helpers'

/** 页面上所有商品图片都已加载成功，并且来自本地 /mock-images/ */
async function expectLocalImagesLoaded(page, selector) {
  const imgs = page.locator(selector)
  await expect(imgs.first()).toBeVisible()
  await expect
    .poll(() =>
      imgs.evaluateAll((list) =>
        list.every(
          (img) => img.complete && img.naturalWidth > 0 && img.src.includes('/mock-images/'),
        ),
      ),
    )
    .toBe(true)
  // 没有"图片暂不可用"的占位
  await expect(page.locator('.product-image.is-error')).toHaveCount(0)
}

test.describe('P0 离线图片', () => {
  test('TC49 离线模式 + 拦截 CDN：首页、搜索页、详情页图片都来自本地并正常显示', async ({
    page,
  }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'offline' })
    const cdnRequests = []
    await page.route(/cdn\.dummyjson\.com/, (route) => {
      cdnRequests.push(route.request().url())
      return route.abort('internetdisconnected')
    })

    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await expectLocalImagesLoaded(page, '.product-card:not(.is-compact) .thumb img')

    await page.goto('/#/search?q=手机')
    await expect(cards(page)).toHaveCount(30)
    await expectLocalImagesLoaded(page, '.product-card .thumb img >> nth=0')

    await page.goto('/#/product/14')
    await expect(page.locator('.thumbs .thumb-btn')).toHaveCount(2) // 离线只提供前 2 张详情图
    await expectLocalImagesLoaded(page, '.detail-card .product-image img')
    expect(cdnRequests).toEqual([])
  })

  test('TC50 自动模式下 CDN 图片加载失败：自动改用本地图片，不出现空白或破图', async ({ page }) => {
    await page.route(/cdn\.dummyjson\.com/, (route) => route.abort('failed'))
    await page.goto('/')
    await expect(cards(page)).toHaveCount(12)
    await expectLocalImagesLoaded(page, '.product-card:not(.is-compact) .thumb img')
  })

  test('TC51 仅在线模式 + 拦截接口：出现错误卡片和重试，恢复后重试成功', async ({ page }) => {
    await seedStorage(page, { 'vueshop:data-mode': 'online' })
    const api = /^https:\/\/dummyjson\.com\//
    await page.route(api, (route) => route.abort('internetdisconnected'))
    await page.goto('/#/products')
    const error = page.locator('.error-state')
    await expect(error).toContainText('数据加载失败')
    await expect(error.getByRole('button', { name: '重试' })).toBeVisible()
    await page.unroute(api)
    await error.getByRole('button', { name: '重试' }).click()
    await expect(cards(page)).toHaveCount(12)
  })
})

test.describe('P0 详情页文字与参数', () => {
  test('TC52 服务信息、库存状态、标签为中文；描述与评价标注英文原文；参数不编造单位', async ({
    page,
  }) => {
    await page.goto('/#/product/14') // Knoll 办公椅
    const card = page.locator('.detail-card')
    await expect(card.locator('.desc-label')).toHaveText('商品描述（英文原文）')
    await expect(page.getByTestId('detail-stock')).toHaveText(/^(有货|库存紧张) · 库存 \d+ 件$/)
    const services = await card.locator('.services li').allInnerTexts()
    expect(services).toHaveLength(3)
    for (const text of services) expect(text).not.toMatch(/[A-Za-z]/)

    const specs = page.locator('.specs')
    await expect(specs).toContainText('办公椅')
    await expect(specs).not.toContainText(/\d\s*(g|cm)\b/)
    await expect(page.locator('.specs-note')).toHaveText('参数为接口原始数值，接口未提供单位')
    await expect(page.locator('.panel-title').nth(1)).toContainText('（英文原文）')
  })
})

test.describe('P0 数量口径', () => {
  test('TC53 顶栏角标显示总件数，超过 99 显示 99+', async ({ page }) => {
    const item = { ...sampleCart[0], stock: 200 }
    await seedStorage(page, { 'vueshop:cart': [{ ...item, quantity: 26 }] })
    await page.goto('/#/cart')
    await expect(page.getByTestId('cart-count')).toHaveText('(26)')
    await expect(page.getByTestId('cart-total-count')).toHaveText('共 26 件商品')
    const input = page.locator('.cart-row .step-input')
    await input.fill('120')
    await input.press('Enter')
    await expect(page.getByTestId('cart-count')).toHaveText('(99+)')
  })

  test('TC54 价格筛选后显示"共 16 件 · 筛选后 n 件"', async ({ page }) => {
    await page.goto('/#/category/smartphones')
    await expect(page.getByTestId('result-count')).toHaveText('共 16 件商品')
    await page.getByLabel('最低价格').fill('300')
    await page.getByRole('button', { name: '确定' }).click()
    const n = await cards(page).count()
    expect(n).toBeLessThan(16)
    await expect(page.getByTestId('result-count')).toHaveText(`共 16 件 · 筛选后 ${n} 件`)
  })
})

test.describe('P0 撤销删除与结算页', () => {
  test('TC55 删除商品后 5 秒内可以撤销，商品回到原来的位置和数量', async ({ page }) => {
    const third = { ...sampleCart[1], id: 7, title: 'Chanel', quantity: 4 }
    await seedStorage(page, { 'vueshop:cart': [sampleCart[0], sampleCart[1], third] })
    await page.goto('/#/cart')
    const ids = () =>
      page.locator('.cart-row').evaluateAll((rows) => rows.map((r) => r.dataset.testid))
    await expect(page.locator('.cart-row')).toHaveCount(3)

    await page.getByTestId('cart-row-6').getByRole('button', { name: '删除' }).click()
    await expect(page.locator('.cart-row')).toHaveCount(2)
    await expect(toast(page)).toContainText('已删除「Calvin Klein CK One 香水」')
    await page.getByTestId('undo-delete').click()

    await expect(page.locator('.cart-row')).toHaveCount(3)
    expect(await ids()).toEqual(['cart-row-1', 'cart-row-6', 'cart-row-7'])
    await expect(page.getByTestId('cart-row-6').locator('.step-input')).toHaveValue('1')
  })

  test('TC56 提交订单后在成功页再次打开 /checkout：不再显示上一单，跳转到购物车', async ({
    page,
  }) => {
    await seedStorage(page, { 'vueshop:cart': sampleCart })
    await page.goto('/#/checkout')
    await page.getByTestId('field-name').fill('张三')
    await page.getByTestId('field-phone').fill('13800138000')
    await page.getByTestId('field-region').fill('广东省 广州市')
    await page.getByTestId('field-address').fill('仑头路 21 号')
    await page.getByTestId('submit-order').click()
    await expect(page.getByTestId('order-success')).toBeVisible()
    await expect(page).toHaveURL(/#\/checkout\?order=VS\d+/)

    await page.goto('/#/checkout')
    await expect(page).toHaveURL(/#\/cart$/)
    await expect(toast(page)).toContainText('购物车为空，先去挑选商品吧')
    await expect(page.getByTestId('order-success')).toHaveCount(0)
  })
})
