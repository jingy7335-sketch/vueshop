<script setup>
/**
 * 商品网格：统一处理"加载中 → 失败 → 空结果 → 正常列表"四种状态
 * 首页、全部商品、分类、搜索、收藏夹、详情页的相关推荐都复用它
 */
import { ref } from 'vue'
import { useSpotlight } from '@/composables/useSpotlight'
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
  // 紧凑模式：一行 6 个紧凑卡片（首页"高分好物"、"最近浏览"）
  compact: { type: Boolean, default: false },
})

defineEmits(['retry'])

// 鼠标聚光：卡片边框沿鼠标位置发光
const gridRef = ref(null)
const { onPointerMove } = useSpotlight(gridRef)
</script>

<template>
  <!-- 1. 加载中：骨架屏 -->
  <div
    v-if="loading"
    class="product-grid"
    :class="{ compact }"
    aria-busy="true"
    aria-label="加载中"
  >
    <div v-for="n in skeletonCount" :key="n" class="skeleton-card">
      <Skeleton
        :width="compact ? '64px' : '120px'"
        :height="compact ? '64px' : '136px'"
        radius="10px"
      />
      <div class="skeleton-lines">
        <Skeleton width="85%" :height="compact ? '14px' : '20px'" />
        <Skeleton v-if="!compact" width="55%" height="20px" />
        <Skeleton width="45%" :height="compact ? '12px' : '14px'" />
        <Skeleton width="38%" :height="compact ? '16px' : '24px'" class="skeleton-price" />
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
  <div
    v-else
    ref="gridRef"
    class="product-grid spotlight"
    :class="{ compact }"
    @pointermove="onPointerMove"
  >
    <ProductCard
      v-for="(item, i) in products"
      :key="item.id"
      :product="item"
      :index="i"
      :compact="compact"
    />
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

/* 紧凑模式：一行 6 个 */
.product-grid.compact {
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
}

.compact .skeleton-card {
  gap: 12px;
  padding: 10px;
}

.compact .skeleton-lines {
  gap: 6px;
  padding-top: 0;
}

.compact .skeleton-price {
  margin-bottom: 0;
}

@media (max-width: 1100px) {
  .product-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .product-grid.compact {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .product-grid {
    grid-template-columns: 1fr;
  }

  .product-grid.compact {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

/*
 * 鼠标聚光（只在支持悬停的设备上生效）
 * ::before —— 卡片内部一圈很淡的蓝色光晕
 * ::after  —— 只露出 1.5px 边框的光圈：用两层 mask 相减（content-box 减去整块），中间被挖空，只剩边框
 */
.spotlight :deep(.product-card)::before,
.spotlight :deep(.product-card)::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.3s ease;
}

.spotlight :deep(.product-card)::before {
  background: radial-gradient(
    320px circle at var(--spot-x, 50%) var(--spot-y, 50%),
    rgba(37, 99, 235, 0.07),
    transparent 60%
  );
}

.spotlight :deep(.product-card)::after {
  z-index: 3;
  padding: 1.5px;
  background: radial-gradient(
    220px circle at var(--spot-x, 50%) var(--spot-y, 50%),
    rgba(37, 99, 235, 0.75),
    transparent 65%
  );
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
}

@media (hover: hover) {
  /* 鼠标在网格里：所有卡片边框都按距离被照亮一点；鼠标所在的卡片完全亮起 */
  .spotlight:hover :deep(.product-card)::after {
    opacity: 0.55;
  }

  .spotlight :deep(.product-card):hover::before,
  .spotlight :deep(.product-card):hover::after {
    opacity: 1;
  }
}
</style>
