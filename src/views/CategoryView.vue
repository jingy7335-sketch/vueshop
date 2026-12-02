<script setup>
/**
 * 分类浏览页：/category/:slug
 * - 分类列表来自 GET /products/categories（全局缓存，只请求一次）
 * - 商品来自 GET /products/category/{slug}，单个分类最多 30 件，一次取完
 * - 排序走接口参数，价格区间在客户端过滤（因为已取回该分类全部商品，过滤结果是完整的）
 */
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getProductsByCategory } from '@/api/product'
import { useProducts } from '@/composables/useProducts'
import { useCategories } from '@/composables/useCategories'
import { usePriceFilter } from '@/composables/usePriceFilter'
import { getCategoryName } from '@/utils/categoryMap'
import { getSortParams, normalizeSort } from '@/utils/sort'
import CategoryTabs from '@/components/CategoryTabs.vue'
import FilterBar from '@/components/FilterBar.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'

const route = useRoute()
const router = useRouter()
const {
  categories,
  loading: categoriesLoading,
  error: categoriesError,
  reload: reloadCategories,
} = useCategories()

const slug = computed(() => String(route.params.slug || ''))
const sort = computed(() => normalizeSort(route.query.sort))

const current = computed(() => categories.value.find((c) => c.slug === slug.value))
const currentName = computed(() => getCategoryName(slug.value, current.value?.enName))

const { products, total, loading, error, load, retry } = useProducts(() =>
  getProductsByCategory(slug.value, getSortParams(sort.value)),
)

const {
  min: priceMin,
  max: priceMax,
  active: priceActive,
  filtered: visibleProducts,
  apply: applyPrice,
  reset: resetPrice,
} = usePriceFilter(products)

// 切换分类时清空价格筛选并重新加载；只切换排序时保留价格筛选
watch(slug, () => resetPrice())
watch([slug, sort], () => load(1), { immediate: true })

function selectCategory(value) {
  router.push({
    path: `/category/${value}`,
    query: route.query.sort ? { sort: route.query.sort } : {},
  })
}

function changeSort(value) {
  router.replace({ query: value === 'default' ? {} : { sort: value } })
}

const hint = computed(() =>
  priceActive.value
    ? `已在该分类的全部 ${products.value.length} 件商品中按价格筛选，匹配 ${visibleProducts.value.length} 件。`
    : '',
)
</script>

<template>
  <div class="container page-section">
    <h1 class="page-title">分类浏览</h1>

    <p v-if="categoriesError && !categories.length" class="categories-error">
      <AppIcon name="alert" :size="16" /> 分类列表加载失败：{{ categoriesError.message }}
      <button type="button" class="btn btn-ghost btn-sm" @click="reloadCategories">重试</button>
    </p>
    <CategoryTabs
      :model-value="slug"
      :categories="categories"
      :loading="categoriesLoading"
      :show-all="false"
      :collapsible="false"
      @update:model-value="selectCategory"
    />

    <section class="category-panel">
      <header class="panel-header">
        <div>
          <h2>{{ currentName }}</h2>
          <p v-if="current && current.enName !== currentName" class="en-name">
            {{ current.enName }}
          </p>
        </div>
        <span v-if="!loading && !error" class="total">共 {{ total }} 件商品</span>
      </header>

      <FilterBar
        :sort="sort"
        :price-min="priceMin"
        :price-max="priceMax"
        :hint="hint"
        @update:sort="changeSort"
        @apply-price="applyPrice"
        @reset-price="resetPrice"
      />

      <ProductGrid :products="visibleProducts" :loading="loading" :error="error" @retry="retry">
        <template #empty>
          <EmptyState
            v-if="priceActive && products.length"
            type="search"
            title="没有符合价格区间的商品"
            :description="`「${currentName}」中没有该价格范围内的商品，试试放宽价格区间`"
          >
            <button type="button" class="btn btn-primary" @click="resetPrice">清除价格筛选</button>
          </EmptyState>
          <EmptyState v-else type="box" title="该分类下暂时没有商品" description="换个分类看看吧" />
        </template>
      </ProductGrid>
    </section>
  </div>
</template>

<style scoped>
.categories-error {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 16px;
  color: var(--color-danger);
}

.panel-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin: 8px 0 16px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}

.panel-header h2 {
  font-size: 22px;
  font-weight: 500;
}

.en-name {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.total {
  color: var(--color-text-secondary);
}
</style>
