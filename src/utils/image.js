/**
 * 商品图片地址处理 —— 全站唯一决定"图片从哪里加载"的地方（由 ProductImage 组件调用）
 *
 * 接口返回的图片都在 https://cdn.dummyjson.com/ 上，国内访问慢（首屏 4~6 秒），离线时也访问不到。
 * scripts/fetch-mock-images.mjs 预先把常用图片镜像到了 public/mock-images/（目录结构不变），
 * 并生成镜像清单 manifest.json。接口数据仍然来自 DummyJSON，只有图片地址在这里换掉。
 *
 * 规则（imageCandidates 返回"依次尝试"的地址，前一个加载失败就换下一个）：
 * - 清单里有这张图 → 先用本站地址（在线、离线都一样）；本站地址失败、且不在离线状态时再试 CDN 原图；
 * - 清单里没有（例如详情页第 3 张以后的图）→ 先用 CDN 原图，失败后改用同一件商品的本站缩略图；
 *   离线 / 降级状态下不访问 CDN，直接用本站缩略图。
 */
import { useAppStore, DATA_MODES } from '@/stores/app'
import { CDN_ORIGIN, LOCAL_IMAGE_DIR } from './mockImageConfig'
// 镜像清单 public/mock-images/manifest.json 的 files 数组，由 vite.config.js 里的插件在构建时打包进来
import mirroredFiles from 'virtual:mock-image-manifest'

/** 已镜像的图片路径集合，例如 product-images/beauty/red-lipstick/thumbnail.webp */
const mirrored = new Set(mirroredFiles)

/** CDN 地址去掉前缀后的路径；不是 CDN 地址返回 '' */
function cdnPath(url) {
  return typeof url === 'string' && url.startsWith(CDN_ORIGIN) ? url.slice(CDN_ORIGIN.length) : ''
}

/** 这张 CDN 图片本站有没有副本 */
export function isMirrored(url) {
  const path = cdnPath(url)
  return Boolean(path) && mirrored.has(path)
}

/**
 * CDN 地址 → 本站地址
 * https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp
 * → /vueshop/mock-images/product-images/beauty/red-lipstick/thumbnail.webp
 * 前缀用 import.meta.env.BASE_URL：本地开发是 "/"，部署到 GitHub Pages 是 "/vueshop/"。
 * 不是 CDN 地址（例如已经是本地地址）时原样返回。
 */
export function toLocalImageUrl(url) {
  const path = cdnPath(url)
  return path ? `${import.meta.env.BASE_URL}${LOCAL_IMAGE_DIR}/${path}` : url
}

/**
 * 同一件商品的本站缩略图（同目录下的 thumbnail.webp），清单里没有时返回 ''
 * .../product-images/beauty/red-lipstick/3.webp → /vueshop/mock-images/product-images/beauty/red-lipstick/thumbnail.webp
 */
export function toLocalThumbnailUrl(url) {
  const path = cdnPath(url)
  if (!path) return ''
  const thumb = path.replace(/[^/]+$/, 'thumbnail.webp')
  return mirrored.has(thumb) ? toLocalImageUrl(CDN_ORIGIN + thumb) : ''
}

/** 当前是否处于离线状态：强制离线，或最近一次数据来自本地兜底（此时 CDN 多半也访问不到） */
export function shouldUseLocalImages() {
  const app = useAppStore()
  return app.dataMode === DATA_MODES.OFFLINE || app.usingMock
}

/** 一张图片依次尝试的地址列表（规则见文件开头），全部失败时 ProductImage 显示"图片暂不可用" */
export function imageCandidates(url) {
  if (!url) return []
  if (!cdnPath(url)) return [url] // 不是 CDN 图片：原样使用
  const offline = shouldUseLocalImages()
  const list = isMirrored(url)
    ? [toLocalImageUrl(url), offline ? '' : url]
    : [offline ? '' : url, toLocalThumbnailUrl(url)]
  return list.filter(Boolean)
}

/** 页面上首先使用的图片地址 */
export function resolveImageUrl(url) {
  return imageCandidates(url)[0] || ''
}
