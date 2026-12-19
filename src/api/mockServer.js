/**
 * 本地模拟接口（离线兜底）
 *
 * 当网络断开、请求超时或者开启了"离线模式"时，request.js 会把请求交给这里处理。
 * 这里用 src/mock 中保存的真实 DummyJSON 数据，按 DummyJSON 的规则在本地"算"出返回结果：
 * 分页（limit/skip）、搜索（q）、排序（sortBy/order）、字段筛选（select）都和线上接口保持一致，
 * 因此页面代码完全不需要知道数据来自网络还是本地。
 */
import { AxiosError } from 'axios'
import products from '@/mock/products.json'
import categories from '@/mock/categories.json'
import { LOCAL_IMAGES_PER_PRODUCT } from '@/utils/mockImageConfig'

/** 模拟网络延迟（毫秒），让骨架屏等加载状态在离线时也能看到；单元测试中设为 0 */
export const mockOptions = { latency: 300 }

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 构造一个和真实 404 一样的 Axios 错误，方便上层统一处理 */
function createHttpError(config, status, message) {
  const response = { status, statusText: 'Not Found', data: { message }, headers: {}, config }
  return new AxiosError(message, AxiosError.ERR_BAD_REQUEST, config, null, response)
}

/**
 * select=title,price → 只保留 id + 指定字段（与 DummyJSON 一致，id 总是返回）
 * 详情多图只返回已经下载到本地的前几张（见 scripts/fetch-mock-images.mjs），离线时不会出现加载不了的图
 */
function pickFields(source, select) {
  const product = source.images
    ? { ...source, images: source.images.slice(0, LOCAL_IMAGES_PER_PRODUCT) }
    : source
  if (!select) return product
  const fields = String(select)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const picked = { id: product.id }
  for (const f of fields) if (f in product) picked[f] = product[f]
  return picked
}

/** sortBy / order 排序（返回新数组，不修改原数据） */
function sortProducts(list, sortBy, order = 'asc') {
  if (!sortBy) return list
  const dir = order === 'desc' ? -1 : 1
  return [...list].sort((a, b) => {
    const x = a[sortBy]
    const y = b[sortBy]
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir
    return String(x).localeCompare(String(y)) * dir
  })
}

/** 统一生成列表类接口的返回格式 { products, total, skip, limit } */
function listResponse(list, params = {}) {
  const sorted = sortProducts(list, params.sortBy, params.order)
  const total = sorted.length
  const skip = Math.max(0, Number(params.skip) || 0)
  // DummyJSON 规则：不传 limit 默认 30；limit=0 表示返回全部
  const rawLimit = params.limit === undefined ? 30 : Number(params.limit)
  const end = rawLimit === 0 ? total : skip + rawLimit
  const page = sorted.slice(skip, end).map((p) => pickFields(p, params.select))
  return { products: page, total, skip, limit: page.length }
}

/**
 * 关键词匹配：标题或描述包含关键词即命中（忽略大小写）
 * 已用 phone / laptop / apple / watch 等关键词与线上接口逐一比对，命中结果完全一致。
 */
function matchKeyword(product, keyword) {
  if (!keyword) return true
  return `${product.title} ${product.description}`.toLowerCase().includes(keyword)
}

/** 模拟 POST /carts/add：根据商品 id 计算金额，返回与 DummyJSON 相同结构的购物车对象 */
function addCart(rawBody) {
  const body = typeof rawBody === 'string' ? JSON.parse(rawBody || '{}') : rawBody || {}
  const lines = (body.products || []).map(({ id, quantity }) => {
    const p = products.find((item) => item.id === Number(id))
    const price = p ? p.price : 0
    const totalCents = Math.round(price * 100) * quantity
    return {
      id: Number(id),
      title: p ? p.title : `Product ${id}`,
      price,
      quantity,
      total: totalCents / 100,
      discountPercentage: p ? p.discountPercentage : 0,
      discountedPrice: Math.round((totalCents / 100) * (1 - (p?.discountPercentage || 0) / 100)),
      thumbnail: p ? p.thumbnail : '',
    }
  })
  const total = lines.reduce((s, l) => s + Math.round(l.total * 100), 0) / 100
  return {
    id: 200 + (Date.now() % 800),
    products: lines,
    total,
    discountedTotal: lines.reduce((s, l) => s + l.discountedPrice, 0),
    userId: body.userId ?? 1,
    totalProducts: lines.length,
    totalQuantity: lines.reduce((s, l) => s + l.quantity, 0),
  }
}

/**
 * 根据 axios 的请求配置，返回模拟的响应数据（相当于一个迷你后端路由表）
 * @param {import('axios').InternalAxiosRequestConfig} config
 */
export async function resolveMock(config) {
  await delay(mockOptions.latency)
  const method = (config.method || 'get').toLowerCase()
  const url = new URL(config.url || '/', 'http://mock.local')
  const params = { ...Object.fromEntries(url.searchParams), ...(config.params || {}) }
  const path = url.pathname.replace(/\/+$/, '') || '/'
  let match

  if (method === 'get') {
    if (path === '/products') return listResponse(products, params)
    if (path === '/products/categories') return categories
    if (path === '/products/category-list') return categories.map((c) => c.slug)
    if (path === '/products/search') {
      const keyword = String(params.q || '')
        .trim()
        .toLowerCase()
      return listResponse(
        products.filter((p) => matchKeyword(p, keyword)),
        params,
      )
    }
    if ((match = path.match(/^\/products\/category\/([^/]+)$/))) {
      const slug = decodeURIComponent(match[1])
      return listResponse(
        products.filter((p) => p.category === slug),
        params,
      )
    }
    if ((match = path.match(/^\/products\/(\d+)$/))) {
      const product = products.find((p) => p.id === Number(match[1]))
      if (!product) throw createHttpError(config, 404, `Product with id '${match[1]}' not found`)
      return pickFields(product, params.select)
    }
  }

  if (method === 'post' && path === '/carts/add') return addCart(config.data)

  throw createHttpError(config, 404, `Mock route not found: ${method.toUpperCase()} ${path}`)
}

/**
 * 离线模式下替换 axios 默认适配器：请求根本不会发到网络，直接由本地数据响应
 */
export async function mockAdapter(config) {
  const data = await resolveMock(config)
  const isPost = (config.method || '').toLowerCase() === 'post'
  return {
    data,
    status: isPost ? 201 : 200,
    statusText: 'OK (mock)',
    headers: { 'x-mock': 'true' },
    config,
    request: null,
  }
}
