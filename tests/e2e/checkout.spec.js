import { test, expect } from '@playwright/test'
import { seedStorage, sampleCart, toast } from './helpers'

test.describe('模拟结算', () => {
  test('TC20 购物车为空时无法进入结算页', async ({ page }) => {
    await page.goto('/#/checkout')
    await expect(page).toHaveURL(/#\/cart$/)
    await expect(toast(page)).toContainText('购物车为空，先去挑选商品吧')
  })

  test('TC21 收货信息校验：不填直接提交显示错误', async ({ page }) => {
    await seedStorage(page, { 'vueshop:cart': sampleCart })
    await page.goto('/#/cart')
    await page.getByRole('button', { name: '模拟结算' }).click()
    await expect(page).toHaveURL(/#\/checkout$/)
    await expect(page.getByTestId('checkout-total')).toContainText('69.97')
    await page.getByTestId('submit-order').click()
    await expect(page.getByText('请填写收货人姓名')).toBeVisible()
    await expect(page.getByText('请填写手机号码')).toBeVisible()
    await page.getByTestId('field-phone').fill('12345')
    await page.getByTestId('field-phone').blur()
    await expect(page.getByText('请输入 11 位有效手机号')).toBeVisible()
  })

  test('TC22 提交订单：调用 POST /carts/add，显示订单号并清空购物车', async ({ page }) => {
    await seedStorage(page, { 'vueshop:cart': sampleCart })
    await page.goto('/#/checkout')
    await page.getByTestId('field-name').fill('张三')
    await page.getByTestId('field-phone').fill('13800138000')
    await page.getByTestId('field-region').fill('广东省 广州市 海珠区')
    await page.getByTestId('field-address').fill('仑头路 21 号 广东财经大学')
    const req = page.waitForRequest((r) => r.url().endsWith('/carts/add') && r.method() === 'POST')
    await page.getByTestId('submit-order').click()
    const body = (await req).postDataJSON()
    expect(body.products).toEqual([
      { id: 1, quantity: 2 },
      { id: 6, quantity: 1 },
    ])
    await expect(page.getByTestId('order-success')).toBeVisible()
    await expect(page.getByTestId('order-no')).toHaveText(/^VS\d{17}$/)
    await expect(page.getByTestId('cart-count')).toHaveText('(0)')
    // 成功页只显示面向用户的说明，不出现接口名称
    await expect(page.locator('.mock-note')).toHaveText('本订单为模拟提交，不会产生真实扣款')
  })
})
