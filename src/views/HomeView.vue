<script setup>
/**
 * 首页：蓝色横幅 + 高分好物 + 全部商品（分类标签 + 商品网格 + "加载更多"）
 *
 * 选中的分类保存在 URL 查询参数 ?cat= 中（URL 是唯一的数据来源）：
 * 刷新页面、浏览器后退都能还原到刚才选中的分类。
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getProducts, getProductsByCategory, getTopRatedByCategory } from '@/api/product'
import { useProducts } from '@/composables/useProducts'
import { useCategories } from '@/composables/useCategories'
import { useViewRoute } from '@/composables/useViewRoute'
import { useAsync } from '@/composables/useAsync'
import CategoryTabs from '@/components/CategoryTabs.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import AppIcon from '@/components/AppIcon.vue'

const PAGE_SIZE = 12

const viewRoute = useViewRoute() // 页面被 KeepAlive 缓存，只读取属于首页的路由
const router = useRouter()
const {
  categories,
  loading: categoriesLoading,
  error: categoriesError,
  reload: reloadCategories,
} = useCategories()

/** 当前分类（来自 URL），空字符串表示"全部商品" */
const activeCategory = computed(() => {
  const cat = viewRoute.value.query.cat
  return typeof cat === 'string' ? cat : ''
})

/**
 * fetcher 决定"从哪个接口取数据"：
 * 全部商品 → GET /products?limit=12&skip=n
 * 某个分类 → GET /products/category/{slug}?limit=12&skip=n
 */
const { products, total, loading, loadingMore, error, hasMore, load, loadMore, retry } =
  useProducts(
    ({ limit, skip }) =>
      activeCategory.value
        ? getProductsByCategory(activeCategory.value, { limit, skip })
        : getProducts({ limit, skip }),
    { pageSize: PAGE_SIZE },
  )

// 分类变化（包括首次进入页面）→ 从第 1 页重新加载
watch(activeCategory, () => load(1), { immediate: true })

/** 横幅上显示的商品总数（只在"全部商品"时记录接口返回的 total） */
const catalogTotal = ref(null)
watch(total, (t) => {
  if (!activeCategory.value && t) catalogTotal.value = t
})

/**
 * 高分好物：GET /products?limit=0&select=...，取回全部商品的精简字段后，
 * 每个分类选评分最高的 1 件，再取评分最高的 6 件（6 件来自 6 个不同分类，见 utils/pickTopByCategory.js）
 * 它返回的 total 就是全部商品数，顺便用来显示横幅上的"在售商品"数量
 * （直接打开带分类的首页时，下面的商品列表拿到的是分类的 total，不能用）
 */
const {
  data: topRated,
  loading: topLoading,
  error: topError,
  run: loadTopRated,
} = useAsync(() => getTopRatedByCategory(6))
loadTopRated().then((res) => {
  if (res?.total) catalogTotal.value ??= res.total
})

/** 点击分类标签：只修改 URL，watch 会负责重新加载数据 */
function selectCategory(slug) {
  router.replace({ query: slug ? { cat: slug } : {} })
}

const loadMoreError = computed(() => error.value && products.value.length > 0)
</script>

<template>
  <div class="container page-section home">
    <!-- 横幅 -->
    <section class="banner">
      <div class="banner-text">
        <h1>发现你喜欢的好物</h1>
        <p>精选商品 · 便捷搜索 · 轻松购物</p>
      </div>
      <div class="banner-stats" aria-hidden="true">
        <RouterLink to="/products" class="stat">
          <strong>{{ catalogTotal ?? '—' }}</strong>
          <span>件在售商品</span>
        </RouterLink>
        <RouterLink to="/category" class="stat">
          <strong>{{ categories.length || '—' }}</strong>
          <span>个商品分类</span>
        </RouterLink>
      </div>
      <!-- 动态背景：3 团模糊色块缓慢漂移（极光）+ 一层细颗粒噪点 -->
      <span class="aurora aurora-1" aria-hidden="true" />
      <span class="aurora aurora-2" aria-hidden="true" />
      <span class="aurora aurora-3" aria-hidden="true" />
      <span class="grain" aria-hidden="true" />
    </section>

    <!-- 高分好物：一行 6 个紧凑卡片 -->
    <section class="top-rated" aria-labelledby="top-rated-title" data-testid="top-rated">
      <header class="section-head">
        <h2 id="top-rated-title" class="section-title">
          高分好物<small>各分类评分最高的好物</small>
        </h2>
        <RouterLink to="/products?sort=rating-desc" class="section-link">
          查看全部商品 <AppIcon name="chevron-right" :size="16" />
        </RouterLink>
      </header>
      <p v-if="topError" class="section-error">
        <AppIcon name="alert" :size="16" /> 高分好物加载失败
        <button type="button" class="retry-link" @click="loadTopRated">重试</button>
      </p>
      <ProductGrid
        v-else
        compact
        :products="topRated?.products || []"
        :loading="topLoading"
        :skeleton-count="6"
      />
    </section>

    <!-- 全部商品：分类标签 + 商品网格 + 加载更多（数据来自 /products） -->
    <h2 class="section-title list-title">全部商品</h2>
    <!-- 标签叫"全部"，避免和导航栏的"全部商品"重名却去往不同页面 -->
    <CategoryTabs
      all-label="全部"
      :model-value="activeCategory"
      :categories="categories"
      :loading="categoriesLoading"
      :error="categoriesError"
      @update:model-value="selectCategory"
      @retry="reloadCategories"
    />

    <!-- 商品网格（含骨架屏 / 失败重试 / 空状态） -->
    <ProductGrid
      :products="products"
      :loading="loading"
      :error="error"
      :skeleton-count="PAGE_SIZE"
      empty-title="该分类下暂时没有商品"
      @retry="retry"
    />

    <!-- 加载更多 -->
    <div v-if="products.length && !loading" class="load-more">
      <p v-if="loadMoreError" class="load-more-error">
        <AppIcon name="alert" :size="16" /> {{ error.message }}
      </p>
      <button
        v-if="hasMore"
        type="button"
        class="btn btn-outline load-more-btn"
        :disabled="loadingMore"
        data-testid="load-more"
        @click="loadMoreError ? retry() : loadMore()"
      >
        <span v-if="loadingMore" class="spinner" />
        {{ loadingMore ? '正在加载…' : loadMoreError ? '重新加载' : '加载更多' }}
      </button>
      <p v-else class="no-more">— 已经到底啦 —</p>
      <p class="progress">已显示 {{ products.length }} / {{ total }} 件商品</p>
    </div>
  </div>
</template>

<style scoped>
.banner {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 122px;
  padding: 26px 38px;
  overflow: hidden;
  isolation: isolate; /* 色块和噪点的层叠只在横幅内部计算 */
  color: #fff;
  background: linear-gradient(115deg, #1d4ed8 0%, #2563eb 55%, #3b82f6 100%);
  border-radius: var(--radius-banner);
  box-shadow: 0 16px 32px -20px rgba(37, 99, 235, 0.8);
}

.banner-text {
  position: relative;
  z-index: 2;
}

.banner h1 {
  font-size: 32px;
  font-weight: 500;
  letter-spacing: 1px;
}

.banner p {
  margin-top: 6px;
  font-size: 18px;
  opacity: 0.92;
}

.banner-stats {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 14px;
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 112px;
  padding: 10px 16px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.12);
  transition: background-color var(--transition-fast);
}

.stat:hover {
  background: rgba(255, 255, 255, 0.22);
}

.stat strong {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.stat span {
  font-size: 13px;
  opacity: 0.88;
}

/*
 * 横幅极光：3 团模糊的彩色圆在横幅里缓慢漂移、缩放。
 * 只改变 transform，浏览器交给 GPU 合成，不会触发页面重新排版，几乎不占性能。
 */
.aurora {
  position: absolute;
  z-index: 0;
  border-radius: 50%;
  filter: blur(44px);
  opacity: 0.75;
  pointer-events: none;
  will-change: transform;
}

.aurora-1 {
  width: 380px;
  height: 380px;
  left: 6%;
  top: -190px;
  background: #60a5fa;
  animation: aurora-1 14s ease-in-out infinite alternate;
}

.aurora-2 {
  width: 320px;
  height: 320px;
  right: 22%;
  bottom: -210px;
  background: #818cf8;
  animation: aurora-2 18s ease-in-out infinite alternate;
}

.aurora-3 {
  width: 260px;
  height: 260px;
  right: -60px;
  top: -120px;
  background: #22d3ee;
  opacity: 0.55;
  animation: aurora-3 11s ease-in-out infinite alternate;
}

@keyframes aurora-1 {
  to {
    transform: translate(220px, 60px) scale(1.2);
  }
}

@keyframes aurora-2 {
  to {
    transform: translate(-260px, -40px) scale(0.85);
  }
}

@keyframes aurora-3 {
  to {
    transform: translate(-140px, 70px) scale(1.25);
  }
}

/* 颗粒噪点：用 SVG 的 feTurbulence 滤镜生成噪声图，以 overlay 方式叠在色块上，增加质感 */
.grain {
  position: absolute;
  inset: 0;
  z-index: 1;
  opacity: 0.28;
  mix-blend-mode: overlay;
  pointer-events: none;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
}

/* 系统开启"减少动态效果"时：色块停在原位，不再漂移 */
@media (prefers-reduced-motion: reduce) {
  .aurora {
    animation: none;
  }
}

.top-rated {
  margin-top: 28px;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 14px;
}

.section-title {
  font-size: 20px;
  font-weight: 500;
}

.section-title small {
  margin-left: 10px;
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text-secondary);
}

.section-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 14px;
  color: var(--color-primary);
  transition: gap var(--transition-fast);
}

.section-link:hover {
  gap: 6px;
}

.section-error {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 18px;
  border-radius: var(--radius-card);
  background: var(--color-card);
  color: var(--color-text-secondary);
}

.retry-link {
  border: none;
  background: none;
  color: var(--color-primary);
  text-decoration: underline;
}

.list-title {
  margin-top: 36px;
}

/* 小标题和分类标签之间不需要那么大的间距 */
.list-title + .category-tabs {
  margin-top: 14px;
}

.load-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-top: 32px;
}

.load-more-btn {
  min-width: 200px;
}

.load-more-error {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-danger);
}

.no-more {
  color: var(--color-text-placeholder);
}

.progress {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--color-primary-soft);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 768px) {
  .banner {
    padding: 22px 20px;
  }

  .banner h1 {
    font-size: 24px;
  }

  .banner p {
    font-size: 15px;
  }

  .banner-stats {
    display: none;
  }
}
</style>
