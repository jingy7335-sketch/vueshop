/**
 * 购物车 Store 单元测试：增、删、改数量、库存限制、合计金额、持久化
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { nextTick } from 'vue'
import { useCartStore, sanitizeCartItems } from '@/stores/cart'
import { getProductName } from '@/utils/productNames'

const KEY = 'vueshop:cart'
const phone = {
  id: 1,
  title: 'iPhone 9',
  price: 19.99,
  thumbnail: 'a.webp',
  category: 'smartphones',
  stock: 5,
}
const sticker = {
  id: 2,
  title: 'Sticker',
  price: 0.1,
  thumbnail: 'b.webp',
  category: 'beauty',
  stock: 100,
}

describe('购物车 Store', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
  })

  it('添加商品：新商品加入列表，重复添加时累加数量', () => {
    const cart = useCartStore()
    expect(cart.addItem(phone, 1)).toEqual({ ok: true, added: 1, reason: undefined })
    cart.addItem(phone, 2)
    expect(cart.items).toHaveLength(1)
    expect(cart.items[0].quantity).toBe(3)
  })

  it('添加时累计数量不能超过库存', () => {
    const cart = useCartStore()
    cart.addItem(phone, 3)
    // 库存 5，已有 3，再加 5 只能加 2
    expect(cart.addItem(phone, 5)).toEqual({ ok: true, added: 2, reason: 'stock' })
    expect(cart.getQuantity(1)).toBe(5)
    // 已达上限，再加失败
    expect(cart.addItem(phone, 1)).toEqual({ ok: false, added: 0, reason: 'stock' })
  })

  it('库存为 0 或数量非法时无法加入', () => {
    const cart = useCartStore()
    expect(cart.addItem({ ...phone, stock: 0 }, 1).ok).toBe(false)
    expect(cart.addItem(phone, 0).reason).toBe('invalid')
    expect(cart.addItem(phone, -2).reason).toBe('invalid')
    expect(cart.isEmpty).toBe(true)
  })

  it('删除商品', () => {
    const cart = useCartStore()
    cart.addItem(phone)
    cart.addItem(sticker)
    cart.removeItem(1)
    expect(cart.items.map((i) => i.id)).toEqual([2])
  })

  it('修改数量：限制在 1 ~ 库存之间，改成 0 视为删除', () => {
    const cart = useCartStore()
    cart.addItem(phone)
    cart.updateQuantity(1, 4)
    expect(cart.getQuantity(1)).toBe(4)
    cart.updateQuantity(1, 99) // 超过库存 5
    expect(cart.getQuantity(1)).toBe(5)
    cart.updateQuantity(1, 0)
    expect(cart.findItem(1)).toBeUndefined()
  })

  it('合计金额按"分"计算，没有浮点误差', () => {
    const cart = useCartStore()
    cart.addItem(phone, 3) // 19.99 × 3
    cart.addItem(sticker, 3) // 0.1 × 3
    // 直接用浮点数计算会得到 60.269999999999996，不等于 60.27
    expect(19.99 * 3 + 0.1 * 3).not.toBe(60.27)
    expect(cart.totalCents).toBe(6027)
    expect(cart.totalPrice).toBe(60.27)
  })

  it('总件数与商品种类数', () => {
    const cart = useCartStore()
    cart.addItem(phone, 2)
    cart.addItem(sticker, 1)
    expect(cart.totalCount).toBe(3)
    expect(cart.kindCount).toBe(2)
  })

  it('清空购物车', () => {
    const cart = useCartStore()
    cart.addItem(phone)
    cart.clearCart()
    expect(cart.isEmpty).toBe(true)
  })

  it('持久化：修改后写入 LocalStorage，刷新（新建 Store）后自动恢复', async () => {
    const cart = useCartStore()
    cart.addItem(phone, 2)
    await nextTick() // watch 在下一个微任务中执行
    expect(JSON.parse(localStorage.getItem(KEY))[0]).toMatchObject({ id: 1, quantity: 2 })

    cart.updateQuantity(1, 3)
    await nextTick()
    expect(JSON.parse(localStorage.getItem(KEY))[0].quantity).toBe(3)

    // 模拟刷新页面：创建新的 Pinia 实例，Store 会从 LocalStorage 读取
    setActivePinia(createPinia())
    const restored = useCartStore()
    expect(restored.items).toHaveLength(1)
    expect(restored.getQuantity(1)).toBe(3)
    expect(restored.totalPrice).toBe(59.97)
  })

  it('LocalStorage 数据被改坏时不会报错，并过滤掉非法数据', () => {
    localStorage.setItem(KEY, '{not json')
    expect(useCartStore().items).toEqual([])

    expect(
      sanitizeCartItems([
        { id: 1, price: 2, quantity: -3 },
        { title: '缺少 id' },
        null,
        { id: 'x', price: 1 },
      ]),
    ).toEqual([
      // 缺少标题时按 id 补上中文名
      {
        id: 1,
        title: getProductName(1),
        price: 2,
        thumbnail: '',
        category: '',
        stock: Infinity,
        quantity: 1,
      },
    ])
  })

  it('顶栏角标显示总件数（不是种类数），超过 99 显示 99+', () => {
    const cart = useCartStore()
    cart.addItem({ ...sticker, stock: 200 }, 26) // 1 种商品、26 件
    expect(cart.kindCount).toBe(1)
    expect(cart.badgeText).toBe('26')
    cart.updateQuantity(2, 120)
    expect(cart.badgeText).toBe('99+')
  })

  it('删除后撤销：商品回到原来的位置，数量不变', () => {
    const cart = useCartStore()
    const third = { ...sticker, id: 3, title: 'Third' }
    cart.addItem(phone, 2)
    cart.addItem(sticker, 5)
    cart.addItem(third, 1)
    const removed = cart.removeItem(2) // 删除中间那件
    expect(cart.items.map((i) => i.id)).toEqual([1, 3])
    expect(cart.restoreItem(removed)).toBe(true)
    expect(cart.items.map((i) => i.id)).toEqual([1, 2, 3])
    expect(cart.getQuantity(2)).toBe(5)
  })

  it('连续删除多件再依次撤销，顺序也能还原；已重新加入的商品不会重复添加', () => {
    const cart = useCartStore()
    cart.addItem(phone)
    cart.addItem(sticker)
    cart.addItem({ ...sticker, id: 3 })
    const a = cart.removeItem(1)
    const b = cart.removeItem(2)
    cart.restoreItem(a)
    cart.restoreItem(b)
    expect(cart.items.map((i) => i.id)).toEqual([1, 2, 3])

    const c = cart.removeItem(3)
    cart.addItem({ ...sticker, id: 3 }, 1)
    expect(cart.restoreItem(c)).toBe(false)
    expect(cart.items.filter((i) => i.id === 3)).toHaveLength(1)
    expect(cart.removeItem(999)).toBeNull()
  })

  it('还能加入的数量 = 库存 − 购物车已有数量，最小为 0；库存未知时不限', () => {
    const cart = useCartStore()
    expect(cart.getRemaining(phone)).toBe(5)
    cart.addItem(phone, 3)
    expect(cart.getRemaining(phone)).toBe(2)
    cart.addItem(phone, 2)
    expect(cart.getRemaining(phone)).toBe(0)
    expect(cart.getRemaining({ ...phone, stock: 4 })).toBe(0) // 库存变少也不会出现负数
    expect(cart.getRemaining({ id: 50 })).toBe(Infinity)
  })
})
