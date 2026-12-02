/**
 * 商品"预览数据" + 共享元素过渡的标记
 *
 * 1. 预览数据：点击商品卡片时，把卡片上已有的数据（标题、价格、缩略图、评分、库存）记下来。
 *    进入详情页后，完整详情还没返回之前就先用这份数据渲染，页面不再是一片骨架屏。
 * 2. 共享元素过渡：被点击的那张卡片的图片区和详情页大图会带上同一个
 *    view-transition-name（"product-hero"），浏览器会把小图平滑放大成大图（View Transitions API）。
 *    同一时刻页面上只能有一个元素使用这个名字，所以用 heroProductId 记录"当前是哪件商品"。
 */
import { ref } from 'vue'

export const HERO_NAME = 'product-hero'
const MAX_PREVIEWS = 60

const previews = new Map()
/** 最近一次被点击的商品 id（它的卡片图和详情大图之间做过渡动画） */
export const heroProductId = ref(null)

/** 记录预览数据并标记为过渡主角 */
export function rememberProduct(product) {
  if (!product || product.id === undefined) return
  const id = Number(product.id)
  previews.delete(id)
  previews.set(id, product)
  // Map 按插入顺序遍历，超过上限时删除最早的一条，避免无限增长
  if (previews.size > MAX_PREVIEWS) previews.delete(previews.keys().next().value)
  heroProductId.value = id
}

/** 读取预览数据，没有则返回 null */
export function getPreview(id) {
  return previews.get(Number(id)) || null
}

/** 返回该商品图片应使用的 view-transition-name */
export function heroName(id) {
  return heroProductId.value === Number(id) ? HERO_NAME : 'none'
}
