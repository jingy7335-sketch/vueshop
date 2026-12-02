/**
 * 抓取 DummyJSON 数据，生成离线兜底用的本地 JSON（src/mock/*.json）
 *
 * 运行：npm run mock:fetch
 *
 * 课程要求的 5 个接口：
 *   /products?limit=12&skip=0、/products/search?q=、/products/categories、
 *   /products/category/{slug}、/products/{id}
 * 其中列表、搜索、分类、详情的数据都来自同一份"全部商品"数据，
 * 所以这里只抓两份完整数据：
 *   products.json   —— /products?limit=0 的完整商品（194 件）
 *   categories.json —— /products/categories 的分类列表
 * 离线时由 src/api/mockServer.js 在本地模拟出 5 个接口的返回格式（分页、搜索、排序都支持）。
 */
import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const BASE = 'https://dummyjson.com'
const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../src/mock')

async function getJson(path) {
  const res = await fetch(BASE + path, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${path} -> HTTP ${res.status}`)
  return res.json()
}

// 去掉页面用不到、体积又大的字段（二维码、条形码、评论者邮箱），减小打包体积
function slimProduct(p) {
  // eslint-disable-next-line no-unused-vars
  const { meta, ...rest } = p
  return {
    ...rest,
    reviews: (p.reviews || []).map(({ rating, comment, date, reviewerName }) => ({
      rating,
      comment,
      date,
      reviewerName,
    })),
  }
}

async function main() {
  await mkdir(outDir, { recursive: true })

  const all = await getJson('/products?limit=0')
  const products = all.products.map(slimProduct)
  await writeFile(resolve(outDir, 'products.json'), JSON.stringify(products))
  console.log(`products.json   ${products.length} 件商品`)

  const categories = await getJson('/products/categories')
  await writeFile(resolve(outDir, 'categories.json'), JSON.stringify(categories, null, 2))
  console.log(`categories.json ${categories.length} 个分类`)

  // 核对：确认分类接口返回的是 {slug, name, url} 对象数组
  const sample = categories[0]
  if (typeof sample !== 'object' || !('slug' in sample)) {
    console.warn('注意：分类接口返回格式与预期不同，请检查 categories.json')
  }
  console.log(`已保存到 ${outDir}`)
}

main().catch((err) => {
  console.error('抓取失败：', err.message)
  process.exit(1)
})
