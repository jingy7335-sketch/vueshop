<script setup>
/**
 * 商品卡片（横向布局，与示意图一致）：左侧浅蓝底图片，右侧标题、"分类 · 评分"、红色价格
 *
 * 整张卡片可点击进入详情页：用一个铺满卡片的 RouterLink（.card-link）实现，
 * 收藏 / 加购按钮通过 z-index 浮在它上面，避免在 <a> 里嵌套 <button>（不符合 HTML 规范）。
 *
 * compact：紧凑变体（小图 + 标题 + 评分 + 价格，不显示收藏 / 加购按钮），
 * 用于首页"高分好物"一行 6 个、"最近浏览"等空间较小的地方，保持和普通卡片同样的横版风格。
 */
import { computed } from 'vue'
import { getCategoryName } from '@/utils/categoryMap'
import { formatRating } from '@/utils/format'
import { useCartStore } from '@/stores/cart'
import { toast } from '@/utils/feedback'
import { rememberProduct, heroName } from '@/composables/useProductHero'
import ProductImage from './ProductImage.vue'
import PriceText from './PriceText.vue'
import FavoriteButton from './FavoriteButton.vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  product: { type: Object, required: true },
  index: { type: Number, default: 0 },
  compact: { type: Boolean, default: false },
})

const cart = useCartStore()
const categoryName = computed(() => getCategoryName(props.product.category))
/** 鼠标悬停提示：完整中文名（英文原名）。标题最多显示 2 行，超出部分是省略号，靠它看全名 */
const fullTitle = computed(() =>
  props.product.titleEn
    ? `${props.product.title}（${props.product.titleEn}）`
    : props.product.title,
)
const soldOut = computed(() => props.product.stock === 0)
/** 库存紧张：1 ~ 9 件时在图片角上提示 */
const lowStock = computed(() => props.product.stock > 0 && props.product.stock < 10)

/** 购物车里已经放满了全部库存（还能加 0 件）：快捷加购按钮禁用 */
const atLimit = computed(() => !soldOut.value && cart.getRemaining(props.product) === 0)
const quickAddLabel = computed(() =>
  soldOut.value ? '已售罄' : atLimit.value ? '已达库存上限' : '加入购物车',
)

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
    :class="{ 'is-compact': compact }"
    :style="{ '--i': index % 12 }"
    :data-testid="`product-${product.id}`"
  >
    <!-- 点击时记下预览数据，并把这张卡片的图片标记为过渡动画的"主角" -->
    <RouterLink
      :to="`/product/${product.id}`"
      class="card-link"
      :aria-label="product.title"
      :title="fullTitle"
      @click="rememberProduct(product)"
    />

    <div class="thumb-wrap">
      <ProductImage
        class="thumb"
        :src="product.thumbnail"
        :alt="product.title"
        :style="{ viewTransitionName: heroName(product.id) }"
      />
      <span v-if="soldOut" class="corner-tag sold-out">已售罄</span>
      <span v-else-if="lowStock" class="corner-tag low-stock">仅剩 {{ product.stock }} 件</span>
    </div>

    <div class="info">
      <!-- 标题最多 2 行，超出显示省略号。整张卡片被 .card-link 覆盖，悬停提示的 title 也加在链接上 -->
      <h3 class="title" :title="fullTitle">
        {{ product.title }}
      </h3>
      <p class="meta">
        <template v-if="!compact">
          <span>{{ categoryName }}</span>
          <span class="dot">·</span>
        </template>
        <span>评分 {{ formatRating(product.rating) }}</span>
      </p>
      <div class="bottom">
        <PriceText :value="product.price" :size="compact ? 'sm' : 'md'" />
        <button
          v-if="!compact"
          type="button"
          class="quick-add"
          :disabled="soldOut || atLimit"
          :aria-label="`将 ${product.title} 加入购物车`"
          :title="quickAddLabel"
          data-testid="quick-add"
          @click.stop.prevent="quickAdd"
        >
          <AppIcon name="cart" :size="17" />
        </button>
      </div>
    </div>

    <FavoriteButton v-if="!compact" class="fav" :product="product" />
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

.corner-tag {
  position: absolute;
  left: 8px;
  top: 8px;
  padding: 2px 8px;
  font-size: 12px;
  line-height: 18px;
  color: #fff;
  border-radius: var(--radius-pill);
}

.sold-out {
  background: rgba(30, 41, 59, 0.72);
}

.low-stock {
  background: rgba(239, 91, 63, 0.9);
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
  /* 右上角收藏按钮宽 32px、距右边 12px，标题右侧留出足够空间，窄屏下也不会被盖住 */
  padding-right: 38px;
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
  border: 1px solid var(--color-border);
  border-radius: 50%;
  color: var(--color-text-placeholder);
  background: #fff;
  transition:
    transform var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

/* 收藏、加购按钮常驻显示：平时浅色，鼠标移到卡片上时高亮（演示时一眼能看到有这两个功能） */
.product-card:hover .quick-add:not(:disabled),
.quick-add:focus-visible {
  color: var(--color-primary);
  border-color: var(--color-primary-soft);
}

.product-card .quick-add:hover:not(:disabled) {
  color: #fff;
  background: var(--color-primary);
  border-color: var(--color-primary);
  transform: scale(1.06);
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
}

.product-card .fav:not(.active) {
  color: var(--color-text-placeholder);
}

.product-card:hover .fav:not(.active) {
  color: var(--color-text-secondary);
}

.product-card .fav:not(.active):hover {
  color: var(--color-price);
}

/* ---------- 紧凑变体 ---------- */
.is-compact {
  gap: 12px;
  padding: 10px;
}

.is-compact:hover {
  transform: translateY(-3px);
}

.is-compact .thumb-wrap {
  width: 64px;
  height: 64px;
}

.is-compact .thumb :deep(img) {
  padding: 4px;
}

.is-compact .corner-tag {
  left: 3px;
  top: 3px;
  padding: 0 5px;
  font-size: 11px;
}

.is-compact .info {
  padding: 0;
}

.is-compact .title {
  padding-right: 0;
  font-size: 14px;
  line-height: 1.35;
}

.is-compact .meta {
  margin-top: 2px;
  font-size: 12px;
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
</style>
