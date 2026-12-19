<script setup>
/**
 * 商品详情页：/product/:id
 *
 * 注意：从"相关推荐"点击另一个商品时，路由从 /product/1 变成 /product/2，
 * Vue Router 会复用同一个组件实例，onMounted 不会再次执行。
 * 所以这里用 watch 监听路由参数 id，id 一变就重新请求（immediate: true 让首次进入也执行）。
 *
 * 从商品卡片进入时，会先用卡片带过来的"预览数据"（标题、价格、缩略图）渲染页面，
 * 完整详情（描述、多图、评价）返回后再补全，同时卡片小图会平滑过渡成详情大图。
 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getProductDetail, getProductsByCategory } from '@/api/product'
import { useAsync } from '@/composables/useAsync'
import { useCartStore } from '@/stores/cart'
import { useHistoryStore } from '@/stores/history'
import { getPreview, heroName } from '@/composables/useProductHero'
import { getCategoryName } from '@/utils/categoryMap'
import { formatDate, formatRating } from '@/utils/format'
import { toast } from '@/utils/feedback'
import {
  localizeShipping,
  localizeWarranty,
  localizeReturnPolicy,
  localizeAvailability,
  localizeTag,
} from '@/utils/productText'
import Breadcrumb from '@/components/Breadcrumb.vue'
import ProductImage from '@/components/ProductImage.vue'
import PriceText from '@/components/PriceText.vue'
import RatingStars from '@/components/RatingStars.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import FavoriteButton from '@/components/FavoriteButton.vue'
import ProductGrid from '@/components/ProductGrid.vue'
import Skeleton from '@/components/Skeleton.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import RecentlyViewed from '@/components/RecentlyViewed.vue'

const route = useRoute()
const cart = useCartStore()
const history = useHistoryStore()

const { data: product, loading, error, run: fetchDetail, retry } = useAsync(getProductDetail)
const {
  data: relatedRes,
  loading: relatedLoading,
  run: fetchRelated,
} = useAsync(getProductsByCategory)

const activeImage = ref(0)
const quantity = ref(1)

watch(
  () => route.params.id,
  async (id) => {
    if (!id) return
    activeImage.value = 0
    quantity.value = 1
    const detail = await fetchDetail(id)
    if (detail) {
      document.title = `${detail.title} - VueShop`
      history.addRecent(detail) // 记录到"最近浏览"
      fetchRelated(detail.category, { limit: 0 })
    }
  },
  { immediate: true },
)

/** 已加载的完整详情（必须是当前路由的商品；切换商品时旧数据不算） */
const full = computed(() =>
  product.value && String(product.value.id) === String(route.params.id) ? product.value : null,
)
/** 页面展示用的数据：完整详情优先，还没返回时先用卡片带过来的预览数据 */
const display = computed(() => full.value || getPreview(route.params.id))

const notFound = computed(() => error.value?.status === 404)
// 页面上不显示商品 id 等技术信息，输出到控制台方便答辩时查看
watch(notFound, (nf) => {
  if (nf) console.info(`[VueShop] GET /products/${route.params.id} 返回 404：商品不存在`)
})
const categoryName = computed(() =>
  display.value ? getCategoryName(display.value.category) : '分类',
)
const images = computed(() => {
  const p = display.value
  if (!p) return []
  return full.value?.images?.length ? full.value.images : [p.thumbnail].filter(Boolean)
})

const breadcrumb = computed(() => [
  { label: '首页', to: '/' },
  display.value
    ? { label: categoryName.value, to: `/category/${display.value.category}` }
    : { label: '分类' },
  { label: '商品详情' },
])

/**
 * 同分类的其他商品：取 6 个或 3 个，让每一行刚好排满（桌面端网格是一行 3 个）
 * 例如分类里只剩 4 件时取 3 件，避免出现"3 + 1"、最后一张单独一行
 */
const related = computed(() => {
  const list = (relatedRes.value?.products || []).filter((p) => p.id !== display.value?.id)
  const count = list.length >= 6 ? 6 : list.length >= 3 ? 3 : list.length
  return list.slice(0, count)
})

// ---------- 库存与加购 ----------
const stock = computed(() => display.value?.stock ?? 0)
const inCart = computed(() => (display.value ? cart.getQuantity(display.value.id) : 0))
/** 还能加入购物车的数量 = 库存 − 购物车里已有的数量（计算在 cart store 的 getRemaining 里） */
const remaining = computed(() =>
  display.value ? cart.getRemaining({ id: display.value.id, stock: stock.value }) : 0,
)
/** 购物车里已经放满了全部库存 */
const atLimit = computed(() => !soldOut.value && remaining.value === 0)
const soldOut = computed(() => stock.value === 0)

/**
 * 库存状态：完整详情返回后用接口的 availabilityStatus（In Stock / Low Stock / Out of Stock）翻译成中文；
 * 还在用预览数据时，按库存数量临时判断
 */
const availability = computed(() => {
  const status = full.value?.availabilityStatus
  if (status) return localizeAvailability(status)
  if (soldOut.value) return '缺货'
  return stock.value < 10 ? '库存紧张' : '有货'
})
const stockText = computed(() =>
  soldOut.value ? availability.value : `${availability.value} · 库存 ${stock.value} 件`,
)

// 剩余可买数量变少时（例如刚加入了购物车），把选择的数量修正到合法范围
watch(remaining, (r) => {
  if (r > 0 && quantity.value > r) quantity.value = r
})

function onOverflow(max) {
  toast.warning(
    inCart.value
      ? `库存 ${stock.value} 件，购物车中已有 ${inCart.value} 件，最多还能加 ${max} 件`
      : `库存仅剩 ${max} 件`,
  )
}

function addToCart() {
  if (!display.value) return
  if (soldOut.value) return toast.warning('该商品已售罄')
  if (remaining.value <= 0) return toast.warning(`购物车中已有 ${inCart.value} 件，已达到库存上限`)

  const result = cart.addItem(display.value, quantity.value)
  if (!result.ok) return toast.warning('库存不足，无法加入购物车')
  toast.success(
    result.reason === 'stock'
      ? `库存不足，已为你加入 ${result.added} 件`
      : `已加入购物车 × ${result.added}，购物车共 ${cart.totalCount} 件`,
  )
  quantity.value = 1
}

/** 商品参数表（只显示接口返回了的字段） */
const specs = computed(() => {
  const p = full.value
  if (!p) return []
  return [
    ['品牌', p.brand],
    ['商品编号', p.sku],
    // DummyJSON 只返回数值、不返回单位，这里如实只显示数值，表格下方另有说明
    ['重量', p.weight ?? ''],
    [
      '尺寸（宽 × 高 × 深）',
      p.dimensions ? `${p.dimensions.width} × ${p.dimensions.height} × ${p.dimensions.depth}` : '',
    ],
    ['标签', p.tags?.map(localizeTag).join(' / ')],
  ].filter(([, v]) => v)
})
</script>

<template>
  <div class="container page-section detail-page">
    <Breadcrumb :items="breadcrumb" />

    <!-- 加载中且没有预览数据：骨架屏 -->
    <div v-if="loading && !display" class="detail-card card" aria-busy="true">
      <Skeleton class="gallery-skeleton" height="100%" radius="12px" />
      <div class="info">
        <Skeleton width="70%" height="34px" />
        <Skeleton width="90%" height="18px" />
        <Skeleton width="60%" height="18px" />
        <Skeleton width="40%" height="20px" />
        <Skeleton width="30%" height="42px" />
        <Skeleton width="45%" height="36px" />
        <Skeleton width="200px" height="52px" radius="12px" />
      </div>
    </div>

    <!-- 商品不存在 -->
    <EmptyState
      v-else-if="notFound"
      class="mt"
      type="notfound"
      title="找不到这件商品"
      description="该商品不存在或已下架"
    >
      <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
      <RouterLink to="/products" class="btn btn-outline">看看其他商品</RouterLink>
    </EmptyState>

    <!-- 请求失败 -->
    <ErrorState v-else-if="error" class="mt" :message="error.message" @retry="retry" />

    <!-- 正常显示（完整详情或预览数据） -->
    <template v-else-if="display">
      <div class="detail-card card">
        <!-- 左侧：大图 + 缩略图 -->
        <div class="gallery">
          <!-- key 用图片序号：预览缩略图换成高清大图时不重新创建组件，用缩略图做占位，不会闪烁 -->
          <Transition name="img-fade" mode="out-in">
            <ProductImage
              :key="activeImage"
              class="main-image"
              :src="images[activeImage]"
              :alt="display.title"
              :lazy="false"
              :icon-size="96"
              :placeholder="activeImage === 0 ? display.thumbnail : ''"
              :style="{ viewTransitionName: heroName(display.id) }"
            />
          </Transition>
          <div v-if="images.length > 1" class="thumbs">
            <button
              v-for="(img, i) in images"
              :key="img"
              type="button"
              class="thumb-btn"
              :class="{ active: i === activeImage }"
              :aria-label="`查看第 ${i + 1} 张图片`"
              @click="activeImage = i"
              @mouseenter="activeImage = i"
            >
              <ProductImage
                :src="img"
                :alt="`${display.title} ${i + 1}`"
                :icon-size="18"
                :lazy="false"
              />
            </button>
          </div>
        </div>

        <!-- 右侧：商品信息 -->
        <div class="info">
          <div class="title-group">
            <h1 class="title" data-testid="detail-title">{{ display.title }}</h1>
            <!-- 英文原名：接口返回的真实标题，中文名来自本地映射表 utils/productNames.js -->
            <p v-if="display.titleEn" class="title-en" data-testid="detail-title-en">
              {{ display.titleEn }}
            </p>
          </div>
          <div v-if="full" class="desc-block">
            <p class="desc-label">商品描述<span class="lang-note">（英文原文）</span></p>
            <p class="desc">{{ full.description }}</p>
          </div>
          <div v-else class="desc-skeleton">
            <Skeleton width="92%" height="16px" />
            <Skeleton width="64%" height="16px" />
          </div>

          <div class="stats">
            <span class="stat">
              <RatingStars :value="display.rating" />
              评分 {{ formatRating(display.rating) }}
            </span>
            <span
              class="stat"
              :class="{ low: availability === '库存紧张', out: soldOut }"
              data-testid="detail-stock"
            >
              {{ stockText }}
            </span>
            <span v-if="display.brand" class="stat brand">{{ display.brand }}</span>
          </div>

          <div class="price-row">
            <PriceText :value="display.price" size="xl" />
          </div>

          <div class="quantity-row">
            <span class="label">购买数量：</span>
            <!-- 已售罄或已加满库存时：数量显示 0 并禁用 -->
            <QuantityStepper
              :model-value="soldOut || atLimit ? 0 : quantity"
              :min="1"
              :max="Math.max(1, remaining)"
              :disabled="soldOut || atLimit"
              @update:model-value="quantity = $event"
              @overflow="onOverflow"
            />
            <span v-if="inCart" class="in-cart">购物车中已有 {{ inCart }} 件</span>
          </div>

          <div class="actions">
            <button
              type="button"
              class="btn btn-primary btn-lg"
              :disabled="soldOut || atLimit"
              data-testid="add-to-cart"
              @click="addToCart"
            >
              <AppIcon name="cart" :size="20" />
              {{ soldOut ? '已售罄' : atLimit ? '已达库存上限' : '加入购物车' }}
            </button>
            <FavoriteButton :product="display" variant="text" />
          </div>

          <ul v-if="full" class="services">
            <li v-if="full.shippingInformation">
              <AppIcon name="truck" :size="16" /> {{ localizeShipping(full.shippingInformation) }}
            </li>
            <li v-if="full.warrantyInformation">
              <AppIcon name="shield" :size="16" /> {{ localizeWarranty(full.warrantyInformation) }}
            </li>
            <li v-if="full.returnPolicy">
              <AppIcon name="rotate-ccw" :size="16" /> {{ localizeReturnPolicy(full.returnPolicy) }}
            </li>
          </ul>
        </div>
      </div>

      <!-- 商品参数 + 用户评价（完整详情返回后显示） -->
      <div v-if="full" class="extra">
        <section class="card panel">
          <h2 class="panel-title">商品参数</h2>
          <dl class="specs">
            <template v-for="[k, v] in specs" :key="k">
              <dt>{{ k }}</dt>
              <dd>{{ v }}</dd>
            </template>
          </dl>
          <p class="specs-note">参数为接口原始数值，接口未提供单位</p>
        </section>

        <section class="card panel">
          <h2 class="panel-title">
            用户评价 {{ full.reviews?.length || 0 }} 条<span class="lang-note">（英文原文）</span>
          </h2>
          <ul v-if="full.reviews?.length" class="reviews">
            <li v-for="(r, i) in full.reviews" :key="i" class="review">
              <div class="review-head">
                <span class="avatar">{{ r.reviewerName?.charAt(0) }}</span>
                <span class="reviewer">{{ r.reviewerName }}</span>
                <RatingStars :value="r.rating" :size="13" />
                <span class="date">{{ formatDate(r.date) }}</span>
              </div>
              <p class="comment">{{ r.comment }}</p>
            </li>
          </ul>
          <p v-else class="no-review">暂无评价</p>
        </section>
      </div>

      <!-- 同类推荐 -->
      <section v-if="full" class="related">
        <h2 class="section-title">同类推荐 · {{ categoryName }}</h2>
        <ProductGrid :products="related" :loading="relatedLoading" :skeleton-count="3">
          <template #empty>
            <p class="no-review">该分类暂无其他商品</p>
          </template>
        </ProductGrid>
      </section>

      <!-- 最近浏览（排除当前商品） -->
      <RecentlyViewed :exclude-id="display.id" />
    </template>
  </div>
</template>

<style scoped>
.detail-page .breadcrumb {
  margin-bottom: 20px;
}

.mt {
  margin-top: 8px;
}

.detail-card {
  display: grid;
  grid-template-columns: minmax(0, 468px) minmax(0, 1fr);
  gap: 46px;
  padding: 27px;
}

/* ---------- 图片区 ---------- */
.gallery {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.main-image,
.gallery-skeleton {
  width: 100%;
  aspect-ratio: 468 / 402;
  border-radius: 12px;
}

.main-image :deep(img),
.main-image :deep(.placeholder) {
  padding: 28px;
}

.desc-label {
  margin-bottom: 4px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.lang-note {
  margin-left: 2px;
  font-size: 12px;
  font-weight: 400;
  color: var(--color-text-placeholder);
}

.specs-note {
  margin-top: 14px;
  font-size: 12px;
  color: var(--color-text-placeholder);
}

.desc-skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.thumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.thumb-btn {
  width: 72px;
  height: 72px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: var(--radius-lg);
  background: none;
  transition: border-color var(--transition-fast);
}

.thumb-btn .product-image {
  width: 100%;
  height: 100%;
  border-radius: 8px;
}

.thumb-btn :deep(img) {
  padding: 4px;
}

.thumb-btn.active,
.thumb-btn:hover {
  border-color: var(--color-primary);
}

.img-fade-enter-active,
.img-fade-leave-active {
  transition: opacity 0.15s ease;
}

.img-fade-enter-from,
.img-fade-leave-to {
  opacity: 0;
}

/* ---------- 信息区 ---------- */
.info {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: 14px;
  min-width: 0;
}

.title {
  font-size: 30px;
  font-weight: 500;
  line-height: 1.3;
}

.title-en {
  margin-top: 4px;
  font-size: 15px;
  color: var(--color-text-placeholder);
}

.desc {
  font-size: 16px;
  color: var(--color-text-secondary);
}

.stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 22px;
  font-size: 16px;
  color: var(--color-text-regular);
}

.stat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.stat.low {
  color: var(--color-warning);
}

.stat.out {
  color: var(--color-danger);
}

.stat small {
  font-size: 13px;
}

.brand {
  padding: 2px 10px;
  font-size: 13px;
  color: var(--color-primary);
  background: var(--color-primary-light);
  border-radius: var(--radius-pill);
}

.price-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 14px;
  margin-top: 4px;
}

.quantity-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.label {
  font-size: 17px;
}

.in-cart {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 14px;
}

.actions .btn-lg {
  min-width: 198px;
}

.services {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin-top: 6px;
  padding-top: 16px;
  border-top: 1px dashed var(--color-border);
  font-size: 13px;
  color: var(--color-text-secondary);
}

.services li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

/* ---------- 参数 / 评价 ---------- */
.extra {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: var(--grid-gap);
  margin-top: var(--grid-gap);
}

.panel {
  padding: 22px 26px;
}

.panel-title,
.section-title {
  margin-bottom: 14px;
  font-size: 18px;
  font-weight: 500;
}

.specs {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 10px 20px;
  margin: 0;
  font-size: 14px;
}

.specs dt {
  color: var(--color-text-secondary);
}

.specs dd {
  margin: 0;
  word-break: break-word;
}

.reviews {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.review {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border);
}

.review:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.review-head {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--color-primary);
  background: var(--color-primary-light);
  font-weight: 600;
}

.reviewer {
  font-weight: 500;
}

.date {
  margin-left: auto;
  color: var(--color-text-placeholder);
}

.comment {
  margin-top: 6px;
  padding-left: 38px;
  color: var(--color-text-regular);
}

.no-review {
  color: var(--color-text-secondary);
}

/* 平板宽度网格变成一行 2 个：只有 3 件时隐藏第 3 件，同样不留单独一张 */
@media (max-width: 1100px) {
  .related :deep(.product-card:nth-child(3):last-child) {
    display: none;
  }
}

.related {
  margin-top: 36px;
}

@media (max-width: 1024px) {
  .detail-card {
    grid-template-columns: 1fr;
    gap: 24px;
  }

  .extra {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .detail-card {
    padding: 16px;
  }

  .title {
    font-size: 22px;
  }
}
</style>
