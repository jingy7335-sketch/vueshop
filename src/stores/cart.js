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
import { fromCents, multiplyCents, formatBadgeCount } from '@/utils/format'
import { getProductName } from '@/utils/productNames'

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
      // 按 id 换成中文名：兼容改成中文名之前就保存在 LocalStorage 里的英文标题
      title: getProductName(i.id, String(i.title ?? '')),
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
  /** 商品种类数（清空购物车的确认文字里使用） */
  const kindCount = computed(() => items.value.length)
  /** 商品总件数（每种商品数量相加） */
  const totalCount = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))
  /**
   * 顶栏"购物车 (n)"的角标：显示总件数，与购物车页"共 n 件商品"口径一致；超过 99 显示 99+
   * （第一版按示意图显示种类数，验收时发现 1 种 26 件会显示成 (1)，和购物车页的 26 对不上，所以改成件数）
   */
  const badgeText = computed(() => formatBadgeCount(totalCount.value))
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

  /** 某商品在购物车里已有的数量 */
  function getQuantity(id) {
    return findItem(id)?.quantity ?? 0
  }

  /**
   * 还能再加入购物车几件 = 库存 − 购物车里已有的数量（最小为 0）
   * 详情页的数量上限、"加入购物车"按钮和卡片快捷加购按钮是否禁用，都用它判断
   * 库存未知（接口没给 stock）时视为不限
   */
  function getRemaining(product) {
    if (!product) return 0
    const stock =
      typeof product.stock === 'number' && Number.isFinite(product.stock) ? product.stock : Infinity
    return Math.max(0, stock - getQuantity(product.id))
  }

  // ---------- actions ----------
  /**
   * 加入购物车
   * 已存在则累加数量；累加后不能超过库存。
   * @returns {{ ok: boolean, added: number, reason?: 'stock' | 'invalid' }}
   */
  function addItem(product, quantity = 1) {
    const qty = Math.floor(Number(quantity))
    if (!product || !Number.isFinite(qty) || qty <= 0)
      return { ok: false, added: 0, reason: 'invalid' }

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

  /**
   * 删除商品，返回"撤销"需要的信息：被删的商品、原来的位置 index、原来排在它后面的商品 id
   * 购物车里没有这件商品时返回 null
   */
  function removeItem(id) {
    const index = items.value.findIndex((i) => i.id === Number(id))
    if (index === -1) return null
    const removed = { item: { ...items.value[index] }, index, nextId: items.value[index + 1]?.id }
    items.value = items.value.filter((i) => i.id !== Number(id))
    return removed
  }

  /**
   * 撤销删除：把商品放回原来的位置，数量不变
   * 优先插到"原来排在它后面的那件商品"前面；那件商品也被删了，就按原来的序号放回。
   * 这样连续删除多件再依次撤销，顺序也能还原。
   * @returns {boolean} 是否恢复成功（这件商品已经重新加入购物车时不重复添加）
   */
  function restoreItem(removed) {
    if (!removed?.item || findItem(removed.item.id)) return false
    const anchor = items.value.findIndex((i) => i.id === removed.nextId)
    const index = anchor !== -1 ? anchor : Math.min(removed.index, items.value.length)
    const next = [...items.value]
    next.splice(index, 0, { ...removed.item })
    items.value = next
    return true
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
    badgeText,
    totalCents,
    totalPrice,
    isEmpty,
    findItem,
    getQuantity,
    getRemaining,
    addItem,
    updateQuantity,
    removeItem,
    restoreItem,
    clearCart,
  }
})
