/**
 * 下载离线演示用的商品图片
 *
 * 运行：npm run mock:images
 *
 * 读取 src/mock/products.json，下载：
 *   - 全部商品的缩略图 thumbnail
 *   - 每件商品详情页多图的前 LOCAL_IMAGES_PER_PRODUCT 张
 * 保存到 public/mock-images/，保持 CDN 上原来的目录结构，例如：
 *   https://cdn.dummyjson.com/product-images/beauty/red-lipstick/thumbnail.webp
 *   → public/mock-images/product-images/beauty/red-lipstick/thumbnail.webp
 *
 * 已经下载过的文件会跳过，中途失败可以重新运行继续下载。
 */
import { mkdir, stat, writeFile, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { CDN_ORIGIN, LOCAL_IMAGE_DIR, LOCAL_IMAGES_PER_PRODUCT } from '../src/utils/mockImageConfig.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(root, 'public', LOCAL_IMAGE_DIR)
const CONCURRENCY = 8
const RETRIES = 3

const products = JSON.parse(await readFile(resolve(root, 'src/mock/products.json'), 'utf8'))
const urls = [
  ...new Set(products.flatMap((p) => [p.thumbnail, ...p.images.slice(0, LOCAL_IMAGES_PER_PRODUCT)])),
].filter((u) => typeof u === 'string' && u.startsWith(CDN_ORIGIN))

async function fileSize(path) {
  try {
    return (await stat(path)).size
  } catch {
    return 0
  }
}

async function download(url) {
  const dest = resolve(outDir, url.slice(CDN_ORIGIN.length))
  const existing = await fileSize(dest)
  if (existing > 0) return { url, size: existing, skipped: true }

  for (let attempt = 1; attempt <= RETRIES; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      await mkdir(dirname(dest), { recursive: true })
      await writeFile(dest, buf)
      return { url, size: buf.length }
    } catch (err) {
      if (attempt === RETRIES) return { url, error: err.message }
    }
  }
}

// 简单的并发池：同时最多 CONCURRENCY 个下载
const results = []
let next = 0
let done = 0
async function worker() {
  while (next < urls.length) {
    const url = urls[next++]
    results.push(await download(url))
    done++
    if (done % 50 === 0 || done === urls.length) console.log(`进度 ${done}/${urls.length}`)
  }
}
console.log(`共 ${urls.length} 张图片（${products.length} 件商品：缩略图 + 前 ${LOCAL_IMAGES_PER_PRODUCT} 张详情图）`)
await Promise.all(Array.from({ length: CONCURRENCY }, worker))

const failed = results.filter((r) => r.error)
const total = results.reduce((s, r) => s + (r.size || 0), 0)
console.log(`完成：${results.length - failed.length} 张，跳过已存在 ${results.filter((r) => r.skipped).length} 张，失败 ${failed.length} 张`)
console.log(`总大小 ${(total / 1048576).toFixed(1)} MB，保存在 ${outDir}`)
for (const f of failed) console.log(`  失败 ${f.url}：${f.error}`)
if (failed.length) process.exitCode = 1
