<script setup>
/**
 * 首页：蓝色横幅 + 分类标签 + 商品网格 + "加载更多"
 *
 * 选中的分类保存在 URL 查询参数 ?cat= 中（URL 是唯一的数据来源）：
 * 刷新页面、浏览器后退都能还原到刚才选中的分类。
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getProducts, getProductsByCategory } from '@/api/product'
import { useProducts } from '@/composables/useProducts'
import { useCategories } from '@/composables/useCategories'
import CategoryTabs from '@/components/CategoryTabs.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import AppIcon from '@/components/AppIcon.vue'

const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()
const { categories, loading: categoriesLoading } = useCategories()

/** 当前分类（来自 URL），空字符串表示"全部商品" */
const activeCategory = computed(() => (typeof route.query.cat === 'string' ? route.query.cat : ''))

/**
 * fetcher 决定"从哪个接口取数据"：
 * 全部商品 → GET /products?limit=12&skip=n
 * 某个分类 → GET /products/category/{slug}?limit=12&skip=n
 */
const { products, total, loading, loadingMore, error, hasMore, load, loadMore, retry } = useProducts(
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
          <span>件精选商品</span>
        </RouterLink>
        <RouterLink to="/category" class="stat">
          <strong>{{ categories.length || '—' }}</strong>
          <span>个商品分类</span>
        </RouterLink>
      </div>
      <span class="deco deco-1" />
      <span class="deco deco-2" />
      <span class="deco deco-3" />
    </section>

    <!-- 分类标签 -->
    <CategoryTabs
      :model-value="activeCategory"
      :categories="categories"
      :loading="categoriesLoading"
      @update:model-value="selectCategory"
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
  color: #fff;
  background: linear-gradient(110deg, #2563eb 0%, #2563eb 55%, #3b7bf6 100%);
  border-radius: var(--radius-banner);
  box-shadow: 0 16px 32px -20px rgba(37, 99, 235, 0.8);
}

.banner-text {
  position: relative;
  z-index: 1;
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
  z-index: 1;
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

/* 横幅装饰圆 */
.deco {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}

.deco-1 {
  width: 260px;
  height: 260px;
  right: -60px;
  top: -150px;
}

.deco-2 {
  width: 160px;
  height: 160px;
  right: 280px;
  bottom: -110px;
}

.deco-3 {
  width: 56px;
  height: 56px;
  left: 46%;
  top: 14px;
  background: rgba(255, 255, 255, 0.1);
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
