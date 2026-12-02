<script setup>
/**
 * 商品详情页：/product/:id
 *
 * 注意：从"相关推荐"点击另一个商品时，路由从 /product/1 变成 /product/2，
 * Vue Router 会复用同一个组件实例，onMounted 不会再次执行。
 * 所以这里用 watch 监听路由参数 id，id 一变就重新请求（immediate: true 让首次进入也执行）。
 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getProductDetail, getProductsByCategory } from '@/api/product'
import { useAsync } from '@/composables/useAsync'
import { useCartStore } from '@/stores/cart'
import { getCategoryName } from '@/utils/categoryMap'
import { formatDate, formatRating } from '@/utils/format'
import { toast } from '@/utils/feedback'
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

const route = useRoute()
const cart = useCartStore()

const { data: product, loading, error, run: fetchDetail, retry } = useAsync(getProductDetail)
const { data: relatedRes, loading: relatedLoading, run: fetchRelated } = useAsync(getProductsByCategory)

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
      fetchRelated(detail.category, { limit: 0 })
    }
  },
  { immediate: true },
)

const notFound = computed(() => error.value?.status === 404)
const categoryName = computed(() => (product.value ? getCategoryName(product.value.category) : '分类'))
const images = computed(() => {
  const p = product.value
  if (!p) return []
  return p.images?.length ? p.images : [p.thumbnail].filter(Boolean)
})

const breadcrumb = computed(() => [
  { label: '首页', to: '/' },
  product.value
    ? { label: categoryName.value, to: `/category/${product.value.category}` }
    : { label: '分类' },
  { label: '商品详情' },
])

/** 同分类的其他商品，最多 6 个 */
const related = computed(() =>
  (relatedRes.value?.products || []).filter((p) => p.id !== product.value?.id).slice(0, 6),
)

// ---------- 库存与加购 ----------
const stock = computed(() => product.value?.stock ?? 0)
const inCart = computed(() => (product.value ? cart.getQuantity(product.value.id) : 0))
/** 还能加入购物车的数量 = 库存 - 购物车里已有的数量 */
const remaining = computed(() => Math.max(0, stock.value - inCart.value))
const soldOut = computed(() => stock.value === 0)

// 剩余可买数量变少时（例如刚加入了购物车），把选择的数量修正到合法范围
watch(remaining, (r) => {
  if (quantity.value > r) quantity.value = Math.max(1, r)
})

function onOverflow(max) {
  toast.warning(inCart.value ? `库存 ${stock.value} 件，购物车中已有 ${inCart.value} 件，最多还能加 ${max} 件` : `库存仅剩 ${max} 件`)
}

function addToCart() {
  if (!product.value) return
  if (soldOut.value) return toast.warning('该商品已售罄')
  if (remaining.value <= 0) return toast.warning(`购物车中已有 ${inCart.value} 件，已达到库存上限`)

  const result = cart.addItem(product.value, quantity.value)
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
  const p = product.value
  if (!p) return []
  return [
    ['品牌', p.brand],
    ['商品编号', p.sku],
    ['重量', p.weight ? `${p.weight} g` : ''],
    ['尺寸', p.dimensions ? `${p.dimensions.width} × ${p.dimensions.height} × ${p.dimensions.depth} cm` : ''],
    ['标签', p.tags?.join(' / ')],
  ].filter(([, v]) => v)
})
</script>

<template>
  <div class="container page-section detail-page">
    <Breadcrumb :items="breadcrumb" />

    <!-- 加载中：骨架屏 -->
    <div v-if="loading" class="detail-card card" aria-busy="true">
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
      title="商品不存在或已下架"
      :description="`没有找到 id 为 ${route.params.id} 的商品`"
    >
      <RouterLink to="/" class="btn btn-primary">返回首页</RouterLink>
      <RouterLink to="/products" class="btn btn-outline">看看其他商品</RouterLink>
    </EmptyState>

    <!-- 请求失败 -->
    <ErrorState v-else-if="error" class="mt" :message="error.message" @retry="retry" />

    <!-- 正常显示 -->
    <template v-else-if="product">
      <div class="detail-card card">
        <!-- 左侧：大图 + 缩略图 -->
        <div class="gallery">
          <Transition name="img-fade" mode="out-in">
            <ProductImage
              :key="images[activeImage]"
              class="main-image"
              :src="images[activeImage]"
              :alt="product.title"
              :lazy="false"
              :icon-size="96"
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
              <ProductImage :src="img" :alt="`${product.title} ${i + 1}`" :icon-size="18" />
            </button>
          </div>
        </div>

        <!-- 右侧：商品信息 -->
        <div class="info">
          <h1 class="title" data-testid="detail-title">{{ product.title }}</h1>
          <p class="desc">{{ product.description }}</p>

          <div class="stats">
            <span class="stat">
              <RatingStars :value="product.rating" />
              评分 {{ formatRating(product.rating) }}
            </span>
            <span class="stat" :class="{ low: stock > 0 && stock < 10, out: soldOut }" data-testid="detail-stock">
              {{ soldOut ? '已售罄' : `库存 ${stock} 件` }}
              <small v-if="stock > 0 && stock < 10">（库存紧张）</small>
            </span>
            <span v-if="product.brand" class="stat brand">{{ product.brand }}</span>
          </div>

          <div class="price-row">
            <PriceText :value="product.price" size="xl" />
          </div>

          <div class="quantity-row">
            <span class="label">购买数量：</span>
            <QuantityStepper
              v-model="quantity"
              :min="1"
              :max="Math.max(1, remaining)"
              :disabled="soldOut || remaining === 0"
              @overflow="onOverflow"
            />
            <span v-if="inCart" class="in-cart">购物车中已有 {{ inCart }} 件</span>
          </div>

          <div class="actions">
            <button
              type="button"
              class="btn btn-primary btn-lg"
              :disabled="soldOut"
              data-testid="add-to-cart"
              @click="addToCart"
            >
              <AppIcon name="cart" :size="20" />
              加入购物车
            </button>
            <FavoriteButton :product="product" variant="text" />
          </div>

          <ul class="services">
            <li v-if="product.shippingInformation"><AppIcon name="truck" :size="16" /> {{ product.shippingInformation }}</li>
            <li v-if="product.warrantyInformation"><AppIcon name="shield" :size="16" /> {{ product.warrantyInformation }}</li>
            <li v-if="product.returnPolicy"><AppIcon name="rotate-ccw" :size="16" /> {{ product.returnPolicy }}</li>
          </ul>
        </div>
      </div>

      <!-- 商品参数 + 用户评价 -->
      <div class="extra">
        <section class="card panel">
          <h2 class="panel-title">商品参数</h2>
          <dl class="specs">
            <template v-for="[k, v] in specs" :key="k">
              <dt>{{ k }}</dt>
              <dd>{{ v }}</dd>
            </template>
          </dl>
        </section>

        <section class="card panel">
          <h2 class="panel-title">用户评价（{{ product.reviews?.length || 0 }}）</h2>
          <ul v-if="product.reviews?.length" class="reviews">
            <li v-for="(r, i) in product.reviews" :key="i" class="review">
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
      <section class="related">
        <h2 class="section-title">同类推荐 · {{ categoryName }}</h2>
        <ProductGrid :products="related" :loading="relatedLoading" :skeleton-count="3">
          <template #empty>
            <p class="no-review">该分类暂无其他商品</p>
          </template>
        </ProductGrid>
      </section>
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

.main-image :deep(img) {
  padding: 28px;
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
  grid-template-columns: 96px 1fr;
  gap: 10px 12px;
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
