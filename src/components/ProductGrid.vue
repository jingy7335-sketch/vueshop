<script setup>
/**
 * 商品网格：统一处理"加载中 → 失败 → 空结果 → 正常列表"四种状态
 * 首页、全部商品、分类、搜索、收藏夹、详情页的相关推荐都复用它
 */
import ProductCard from './ProductCard.vue'
import Skeleton from './Skeleton.vue'
import ErrorState from './ErrorState.vue'
import EmptyState from './EmptyState.vue'

defineProps({
  products: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  error: { type: [Object, Error], default: null },
  skeletonCount: { type: Number, default: 6 },
  emptyTitle: { type: String, default: '暂时没有商品' },
  emptyDescription: { type: String, default: '' },
  emptyType: { type: String, default: 'search' },
})

defineEmits(['retry'])
</script>

<template>
  <!-- 1. 加载中：骨架屏 -->
  <div v-if="loading" class="product-grid" aria-busy="true" aria-label="加载中">
    <div v-for="n in skeletonCount" :key="n" class="skeleton-card">
      <Skeleton width="120px" height="136px" radius="10px" />
      <div class="skeleton-lines">
        <Skeleton width="85%" height="20px" />
        <Skeleton width="55%" height="20px" />
        <Skeleton width="45%" height="14px" />
        <Skeleton width="38%" height="24px" class="skeleton-price" />
      </div>
    </div>
  </div>

  <!-- 2. 请求失败：错误卡片 + 重试 -->
  <ErrorState
    v-else-if="error && !products.length"
    :message="error.message"
    @retry="$emit('retry')"
  />

  <!-- 3. 没有数据：空状态（父组件可以通过 empty 插槽自定义） -->
  <slot v-else-if="!products.length" name="empty">
    <EmptyState :type="emptyType" :title="emptyTitle" :description="emptyDescription" />
  </slot>

  <!-- 4. 正常列表 -->
  <div v-else class="product-grid">
    <ProductCard v-for="(item, i) in products" :key="item.id" :product="item" :index="i" />
  </div>
</template>

<style scoped>
.product-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--grid-gap);
}

.skeleton-card {
  display: flex;
  gap: 20px;
  padding: 12px;
  background: var(--color-card);
  border-radius: var(--radius-card);
}

.skeleton-lines {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
}

.skeleton-price {
  margin-top: auto;
  margin-bottom: 8px;
}

@media (max-width: 1100px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .product-grid {
    grid-template-columns: 1fr;
  }
}
</style>
