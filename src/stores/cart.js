/**
 * 购物车 Store（Pinia，组合式写法）
 *
 * 数据流：页面调用 action（addItem / updateQuantity / removeItem）→ 修改 items
 *        → getters（总件数、总金额）自动重新计算 → watch 监听到变化写入 LocalStorage
 * 刷新页面时：Store 初始化会先从 LocalStorage 读出上次保存的 items，所以购物车不会丢。
 */
import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import { storage, STORAGE_KEYS, fullKey } from '@/utils/storage'
import { fromCents, multiplyCents } from '@/utils/format'

/**
 * 校验并清洗从 LocalStorage 读出的数据
 * 防止数据被手动改坏（缺字段、数量为负数等）导致页面报错
 */
export function sanitizeCartItems(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((i) => i && Number.isFinite(Number(i.id)) && Number.isFinite(Number(i.price)))
    .map((i) => ({
      id: Number(i.id),
      title: String(i.title ?? ''),
      price: Number(i.price),
      thumbnail: String(i.thumbnail ?? ''),
      category: String(i.category ?? ''),
      // 注意：Infinity 经 JSON 序列化会变成 null，所以这里不能用 Number(null) === 0 判断
      stock: typeof i.stock === 'number' && Number.isFinite(i.stock) ? i.stock : Infinity,
      quantity: Math.max(1, Math.floor(Number(i.quantity) || 1)),
    }))
}

export const useCartStore = defineStore('cart', () => {
  // ---------- state ----------
  // 初始化时从 LocalStorage 恢复
  const items = ref(sanitizeCartItems(storage.get(STORAGE_KEYS.CART, [])))

  // ---------- getters ----------
  /** 商品种类数（导航栏"购物车 (n)"显示的数字，与示意图一致） */
  const kindCount = computed(() => items.value.length)
  /** 商品总件数（每种商品数量相加） */
  const totalCount = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))
  /** 合计金额（分）：用整数累加，避免浮点误差 */
  const totalCents = computed(() =>
    items.value.reduce((sum, i) => sum + multiplyCents(i.price, i.quantity), 0),
  )
  /** 合计金额（元） */
  const totalPrice = computed(() => fromCents(totalCents.value))
  const isEmpty = computed(() => items.value.length === 0)

  function findItem(id) {
    return items.value.find((i) => i.id === Number(id))
  }

  /** 某商品在购物车里已有的数量（详情页计算"还能再加几件"时用） */
  function getQuantity(id) {
    return findItem(id)?.quantity ?? 0
  }

  // ---------- actions ----------
  /**
   * 加入购物车
   * 已存在则累加数量；累加后不能超过库存。
   * @returns {{ ok: boolean, added: number, reason?: 'stock' | 'invalid' }}
   */
  function addItem(product, quantity = 1) {
    const qty = Math.floor(Number(quantity))
    if (!product || !Number.isFinite(qty) || qty <= 0) return { ok: false, added: 0, reason: 'invalid' }

    const stock =
      typeof product.stock === 'number' && Number.isFinite(product.stock) ? product.stock : Infinity
    const existing = findItem(product.id)
    const current = existing ? existing.quantity : 0
    const canAdd = Math.min(qty, stock - current) // 最多还能加几件

    if (canAdd <= 0) return { ok: false, added: 0, reason: 'stock' }

    if (existing) {
      existing.quantity += canAdd
      existing.stock = stock // 顺便更新为最新库存
    } else {
      items.value.push({
        id: product.id,
        title: product.title,
        price: product.price,
        thumbnail: product.thumbnail,
        category: product.category,
        stock,
        quantity: canAdd,
      })
    }
    // canAdd < qty 说明被库存截断了，只加入了一部分
    return { ok: true, added: canAdd, reason: canAdd < qty ? 'stock' : undefined }
  }

  /**
   * 修改数量：限制在 1 ~ 库存之间；传入 0 或负数视为删除
   */
  function updateQuantity(id, quantity) {
    const item = findItem(id)
    if (!item) return
    const qty = Math.floor(Number(quantity))
    if (!Number.isFinite(qty)) return
    if (qty <= 0) {
      removeItem(id)
      return
    }
    item.quantity = Math.min(qty, item.stock)
  }

  function removeItem(id) {
    items.value = items.value.filter((i) => i.id !== Number(id))
  }

  function clearCart() {
    items.value = []
  }

  // ---------- 持久化 ----------
  // deep: true 才能监听到 item.quantity 这种深层属性的变化
  watch(items, (val) => storage.set(STORAGE_KEYS.CART, val), { deep: true })

  // 多标签页同步：在另一个标签页修改了购物车，这里也跟着更新
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === fullKey(STORAGE_KEYS.CART)) {
        items.value = sanitizeCartItems(storage.get(STORAGE_KEYS.CART, []))
      }
    })
  }

  return {
    items,
    kindCount,
    totalCount,
    totalCents,
    totalPrice,
    isEmpty,
    findItem,
    getQuantity,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  }
})
