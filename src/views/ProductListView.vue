<script setup>
/**
 * 全部商品页：服务端分页 + 服务端排序 + 客户端价格筛选
 *
 * 页码和排序方式都放在 URL 查询参数里（?page=2&sort=price-asc），
 * 这样刷新页面、分享链接、浏览器前进后退都能还原到同一页。
 */
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getProducts } from '@/api/product'
import { useProducts } from '@/composables/useProducts'
import { usePriceFilter } from '@/composables/usePriceFilter'
import { getSortParams, normalizeSort, priceRangeLabel } from '@/utils/sort'
import { useViewRoute } from '@/composables/useViewRoute'
import FilterBar from '@/components/FilterBar.vue'
import ActiveFilters from '@/components/ActiveFilters.vue'
import ResultCount from '@/components/ResultCount.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import Pagination from '@/components/Pagination.vue'
import EmptyState from '@/components/EmptyState.vue'

const PAGE_SIZE = 12

const route = useRoute()
const router = useRouter()
const viewRoute = useViewRoute()

const page = computed(() => Math.max(1, Number.parseInt(viewRoute.value.query.page, 10) || 1))
const sort = computed(() => normalizeSort(viewRoute.value.query.sort))

// 排序参数直接交给接口：GET /products?limit=12&skip=12&sortBy=price&order=asc
const { products, total, loading, error, load, retry } = useProducts(
  ({ limit, skip }) => getProducts({ limit, skip, ...getSortParams(sort.value) }),
  { pageSize: PAGE_SIZE },
)

// 价格区间：在当前页已加载的 12 件商品上做客户端过滤
const {
  min: priceMin,
  max: priceMax,
  active: priceActive,
  filtered: visibleProducts,
  apply: applyPrice,
  reset: resetPrice,
} = usePriceFilter(products)

// 页码或排序变化 → 重新请求
watch([page, sort], ([p]) => load(p), { immediate: true })

// 页码超出范围（例如手动输入 ?page=99）：加载完拿到总数后，自动跳到最后一页
watch(total, (t) => {
  const last = Math.ceil(t / PAGE_SIZE)
  if (t > 0 && page.value > last) {
    router.replace({ query: { ...route.query, page: last > 1 ? last : undefined } })
  }
})

function changePage(p) {
  router.push({ query: { ...route.query, page: p > 1 ? p : undefined } })
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function changeSort(value) {
  // 切换排序后回到第 1 页
  router.push({
    query: { ...route.query, sort: value === 'default' ? undefined : value, page: undefined },
  })
}

/** 已选条件标签（目前只有价格区间） */
const filterChips = computed(() => {
  const label = priceRangeLabel(priceMin.value, priceMax.value)
  return label ? [{ key: 'price', label }] : []
})

const hint = computed(() =>
  priceActive.value
    ? `价格筛选在当前页已加载的 ${products.value.length} 件商品中进行（客户端过滤），匹配 ${visibleProducts.value.length} 件；翻页后对新的一页继续生效。`
    : '',
)
</script>

<template>
  <div class="container page-section">
    <header class="list-header">
      <h1 class="page-title">全部商品</h1>
      <!-- 价格筛选只作用于当前页，所以写"本页筛选后" -->
      <ResultCount
        v-if="total"
        :total="total"
        :filtered="priceActive ? visibleProducts.length : null"
        scope="本页"
      />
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
    <ActiveFilters :chips="filterChips" @remove="resetPrice" @clear="resetPrice" />

    <ProductGrid
      :products="visibleProducts"
      :loading="loading"
      :error="error"
      :skeleton-count="PAGE_SIZE"
      @retry="retry"
    >
      <template #empty>
        <EmptyState
          v-if="priceActive && products.length"
          type="search"
          title="当前页没有符合价格区间的商品"
          description="可以调整价格区间，或者切换到其他页看看"
        >
          <button type="button" class="btn btn-primary" @click="resetPrice">清除价格筛选</button>
        </EmptyState>
        <EmptyState v-else type="box" title="这一页没有商品" description="页码超出了范围">
          <button type="button" class="btn btn-primary" @click="changePage(1)">回到第 1 页</button>
        </EmptyState>
      </template>
    </ProductGrid>

    <Pagination
      v-if="!loading && !error"
      :model-value="page"
      :total="total"
      :page-size="PAGE_SIZE"
      @update:model-value="changePage"
    />
  </div>
</template>

<style scoped>
.list-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-bottom: 20px;
}
</style>
