/**
 * 商品图片地址处理 —— 全站唯一决定"图片从哪里加载"的地方（由 ProductImage 组件调用）
 *
 * 接口返回的图片都在 https://cdn.dummyjson.com/ 上。离线演示时这个 CDN 访问不到，
 * 所以 scripts/fetch-mock-images.mjs 预先把图片下载到了 public/mock-images/（目录结构不变）。
 *
 * 规则：
 * - 离线模式，或"自动"模式下接口请求失败、已经降级为本地数据 → 直接用本地图片；
 * - 其他情况用 CDN 图片；CDN 图片加载失败时，ProductImage 会再试一次本地图片（toLocalImageUrl）。
 */
import { useAppStore, DATA_MODES } from '@/stores/app'
import { CDN_ORIGIN, LOCAL_IMAGE_DIR } from './mockImageConfig'

/**
 * CDN 地址 → 本地地址
 * https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp
 * → /vueshop/mock-images/product-images/beauty/red-lipstick/thumbnail.webp
 * 前缀用 import.meta.env.BASE_URL：本地开发是 "/"，部署到 GitHub Pages 是 "/vueshop/"。
 * 不是 CDN 地址（例如已经是本地地址）时原样返回。
 */
export function toLocalImageUrl(url) {
  if (typeof url !== 'string' || !url.startsWith(CDN_ORIGIN)) return url
  return `${import.meta.env.BASE_URL}${LOCAL_IMAGE_DIR}/${url.slice(CDN_ORIGIN.length)}`
}

/** 当前是否应该使用本地图片：强制离线，或最近一次数据来自本地兜底 */
export function shouldUseLocalImages() {
  const app = useAppStore()
  return app.dataMode === DATA_MODES.OFFLINE || app.usingMock
}

/** 页面上实际使用的图片地址 */
export function resolveImageUrl(url) {
  if (!url) return ''
  return shouldUseLocalImages() ? toLocalImageUrl(url) : url
}
