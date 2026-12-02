<script setup>
/**
 * 商品卡片（横向布局，与示意图一致）：左侧浅蓝底图片，右侧标题、"分类 · 评分"、红色价格
 *
 * 整张卡片可点击进入详情页：用一个铺满卡片的 RouterLink（.card-link）实现，
 * 收藏 / 加购按钮通过 z-index 浮在它上面，避免在 <a> 里嵌套 <button>（不符合 HTML 规范）。
 */
import { computed } from 'vue'
import { getCategoryName } from '@/utils/categoryMap'
import { formatRating } from '@/utils/format'
import { useCartStore } from '@/stores/cart'
import { toast } from '@/utils/feedback'
import ProductImage from './ProductImage.vue'
import PriceText from './PriceText.vue'
import FavoriteButton from './FavoriteButton.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  product: { type: Object, required: true },
  index: { type: Number, default: 0 },
})

const cart = useCartStore()
const categoryName = computed(() => getCategoryName(props.product.category))
const soldOut = computed(() => props.product.stock === 0)

/** 快速加购：加入 1 件，超过库存时给出提示 */
function quickAdd() {
  const result = cart.addItem(props.product, 1)
  if (result.ok) toast.success('已加入购物车')
  else toast.warning(soldOut.value ? '该商品已售罄' : '购物车中该商品已达库存上限')
}
</script>

<template>
  <article
    class="product-card"
    :style="{ '--i': index % 12 }"
    :data-testid="`product-${product.id}`"
  >
    <RouterLink :to="`/product/${product.id}`" class="card-link" :aria-label="product.title" />

    <div class="thumb-wrap">
      <ProductImage class="thumb" :src="product.thumbnail" :alt="product.title" />
      <span v-if="soldOut" class="sold-out">已售罄</span>
    </div>

    <div class="info">
      <h3 class="title" :title="product.title">{{ product.title }}</h3>
      <p class="meta">
        <span>{{ categoryName }}</span>
        <span class="dot">·</span>
        <span>评分 {{ formatRating(product.rating) }}</span>
      </p>
      <div class="bottom">
        <PriceText :value="product.price" size="md" />
        <button
          type="button"
          class="quick-add"
          :disabled="soldOut"
          :aria-label="`将 ${product.title} 加入购物车`"
          title="加入购物车"
          @click.stop.prevent="quickAdd"
        >
          <AppIcon name="cart" :size="17" />
        </button>
      </div>
    </div>

    <FavoriteButton class="fav" :product="product" />
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  display: flex;
  gap: 20px;
  padding: 12px;
  background: var(--color-card);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
  transition:
    transform var(--transition),
    box-shadow var(--transition);
  animation: card-in 0.4s var(--ease-out) both;
  animation-delay: calc(var(--i) * 30ms);
}

/* 悬停：上浮 + 阴影 */
.product-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-hover);
}

.card-link {
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
}

.thumb-wrap {
  position: relative;
  flex-shrink: 0;
  width: 120px;
  height: 136px;
}

.thumb {
  width: 100%;
  height: 100%;
}

.thumb :deep(img) {
  padding: 8px;
}

.product-card:hover .thumb :deep(img) {
  transform: scale(1.06);
}

.sold-out {
  position: absolute;
  left: 8px;
  top: 8px;
  padding: 2px 8px;
  font-size: 12px;
  color: #fff;
  background: rgba(30, 41, 59, 0.72);
  border-radius: var(--radius-pill);
}

.info {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  padding: 14px 4px 6px 0;
}

.title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.4;
  color: var(--color-text);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  padding-right: 28px;
  transition: color var(--transition-fast);
}

.product-card:hover .title {
  color: var(--color-primary);
}

.meta {
  margin-top: 8px;
  font-size: 14px;
  color: var(--color-text-secondary);
}

.dot {
  margin: 0 6px;
}

.bottom {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
}

.quick-add,
.fav {
  position: relative;
  z-index: 2;
}

.quick-add {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--color-primary-soft);
  border-radius: 50%;
  color: var(--color-primary);
  background: #fff;
  opacity: 0;
  transform: scale(0.85);
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.product-card:hover .quick-add,
.quick-add:focus-visible {
  opacity: 1;
  transform: scale(1);
}

.quick-add:hover:not(:disabled) {
  color: #fff;
  background: var(--color-primary);
}

.quick-add:disabled {
  cursor: not-allowed;
  color: var(--color-text-placeholder);
  border-color: var(--color-border);
}

.fav {
  position: absolute;
  top: 12px;
  right: 12px;
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.product-card:hover .fav,
.fav.active,
.fav:focus-visible {
  opacity: 1;
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

/* 触屏设备没有 hover，按钮始终显示 */
@media (hover: none) {
  .quick-add,
  .fav {
    opacity: 1;
    transform: none;
  }
}
</style>
