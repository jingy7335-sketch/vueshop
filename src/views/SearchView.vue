<script setup>
/**
 * 搜索结果页：/search?q=关键词
 * - 调用 GET /products/search?q=xxx（limit=0 一次取回全部结果，排序走接口参数）
 * - 分类标签由搜索结果"统计"出来（只显示结果里出现过的分类和数量），点击后在客户端筛选
 * - 价格区间同样在客户端筛选
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { searchProducts } from '@/api/product'
import { useProducts } from '@/composables/useProducts'
import { usePriceFilter } from '@/composables/usePriceFilter'
import { getCategoryName } from '@/utils/categoryMap'
import { getSortParams, normalizeSort, priceRangeLabel } from '@/utils/sort'
import { useViewRoute } from '@/composables/useViewRoute'
import { HOT_KEYWORDS } from '@/utils/constants'
import { useHistoryStore } from '@/stores/history'
import CategoryTabs from '@/components/CategoryTabs.vue'
import FilterBar from '@/components/FilterBar.vue'
import ActiveFilters from '@/components/ActiveFilters.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import EmptyState from '@/components/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const viewRoute = useViewRoute()
const history = useHistoryStore()

const keyword = computed(() => {
  const q = viewRoute.value.query.q
  return typeof q === 'string' ? q.trim() : ''
})
const sort = computed(() => normalizeSort(viewRoute.value.query.sort))
const activeCategory = ref('')

const { products, total, loading, error, load, retry } = useProducts(() =>
  searchProducts(keyword.value, getSortParams(sort.value)),
)

/** 统计搜索结果中每个分类的商品数，按数量从多到少排列 */
const resultCategories = computed(() => {
  const counter = new Map()
  for (const p of products.value) counter.set(p.category, (counter.get(p.category) || 0) + 1)
  return [...counter.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, count]) => ({ slug, name: getCategoryName(slug), count }))
})

/** 第一步：按分类筛选 */
const categoryFiltered = computed(() =>
  activeCategory.value
    ? products.value.filter((p) => p.category === activeCategory.value)
    : products.value,
)

/** 第二步：按价格区间筛选 */
const {
  min: priceMin,
  max: priceMax,
  active: priceActive,
  filtered: visibleProducts,
  apply: applyPrice,
  reset: resetPrice,
} = usePriceFilter(categoryFiltered)

/** 已选条件标签：分类 + 价格区间，可以单独移除 */
const filterChips = computed(() => {
  const chips = []
  if (activeCategory.value) {
    chips.push({ key: 'category', label: getCategoryName(activeCategory.value) })
  }
  const price = priceRangeLabel(priceMin.value, priceMax.value)
  if (price) chips.push({ key: 'price', label: price })
  return chips
})

function removeFilter(key) {
  if (key === 'category') activeCategory.value = ''
  else resetPrice()
}

const filtering = computed(() => Boolean(activeCategory.value) || priceActive.value)

// 换了关键词：清空筛选条件
watch(keyword, () => {
  activeCategory.value = ''
  resetPrice()
})

// 每次搜索都记入"搜索历史"（无论是从搜索框、热门词还是直接打开链接进来的）
watch(
  keyword,
  (k) => {
    if (k) history.addKeyword(k)
  },
  { immediate: true },
)

// 关键词或排序变化 → 重新搜索（关键词为空时不请求）
watch(
  [keyword, sort],
  () => {
    if (keyword.value) load(1)
  },
  { immediate: true },
)

function changeSort(value) {
  router.replace({ query: { ...route.query, sort: value === 'default' ? undefined : value } })
}

function searchFor(word) {
  router.push({ path: '/search', query: { q: word } })
}

function clearFilters() {
  activeCategory.value = ''
  resetPrice()
}
</script>

<template>
  <div class="container page-section">
    <!-- 没有输入关键词 -->
    <template v-if="!keyword">
      <h1 class="page-title">搜索商品</h1>
      <EmptyState
        class="mt"
        type="search"
        title="请输入要搜索的商品名称"
        description="在页面顶部的搜索框输入关键词，按回车或点击放大镜即可搜索"
      >
        <button
          v-for="w in HOT_KEYWORDS"
          :key="w"
          type="button"
          class="btn btn-outline btn-sm"
          @click="searchFor(w)"
        >
          {{ w }}
        </button>
      </EmptyState>
    </template>

    <template v-else>
      <header class="search-header">
        <h1 class="page-title">
          搜索结果：<span class="keyword">{{ keyword }}</span>
        </h1>
        <span v-if="!loading && !error" class="total" data-testid="search-total">
          共找到 {{ total }} 件商品<template v-if="filtering"
            >，筛选后 {{ visibleProducts.length }} 件</template
          >
        </span>
      </header>

      <CategoryTabs
        v-if="products.length"
        v-model="activeCategory"
        :categories="resultCategories"
        :all-count="products.length"
      />

      <FilterBar
        v-if="products.length"
        :sort="sort"
        :price-min="priceMin"
        :price-max="priceMax"
        @update:sort="changeSort"
        @apply-price="applyPrice"
        @reset-price="resetPrice"
      />
      <ActiveFilters :chips="filterChips" @remove="removeFilter" @clear="clearFilters" />

      <ProductGrid :products="visibleProducts" :loading="loading" :error="error" @retry="retry">
        <template #empty>
          <!-- 有结果但被筛选条件过滤光了 -->
          <EmptyState
            v-if="products.length"
            type="search"
            title="当前筛选条件下没有商品"
            description="试试切换分类或放宽价格区间"
          >
            <button type="button" class="btn btn-primary" @click="clearFilters">
              清除筛选条件
            </button>
          </EmptyState>
          <!-- 接口返回 0 条结果 -->
          <EmptyState
            v-else
            type="search"
            :title="`没有找到与“${keyword}”相关的商品`"
            description="商品标题为英文，换个英文关键词试试，例如："
            data-testid="search-empty"
          >
            <div class="hot-words">
              <button
                v-for="w in HOT_KEYWORDS"
                :key="w"
                type="button"
                class="btn btn-outline btn-sm"
                @click="searchFor(w)"
              >
                {{ w }}
              </button>
            </div>
            <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
          </EmptyState>
        </template>
      </ProductGrid>
    </template>
  </div>
</template>

<style scoped>
.search-header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 16px;
  margin-bottom: 20px;
}

.search-header + .category-tabs {
  margin-top: 0;
}

.keyword {
  color: var(--color-text);
}

.total {
  color: var(--color-text-secondary);
}

.mt {
  margin-top: 24px;
}

.hot-words {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  flex-basis: 100%;
  margin-bottom: 8px;
}
</style>
