<script setup>
/**
 * 购物车页：所有数据都来自 Pinia 的 cart store（store 已自动持久化到 LocalStorage）
 * - 修改数量：限制在 1 ~ 库存之间
 * - 数量为 1 时再点 −：二次确认是否删除
 * - 底部：共 n 件商品、合计金额（按"分"计算，避免浮点误差）、模拟结算
 */
import { useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { getCategoryName } from '@/utils/categoryMap'
import { formatPrice, fromCents, multiplyCents } from '@/utils/format'
import { toast, confirmDialog } from '@/utils/feedback'
import ProductImage from '@/components/ProductImage.vue'
import PriceText from '@/components/PriceText.vue'
import QuantityStepper from '@/components/QuantityStepper.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'
import RecentlyViewed from '@/components/RecentlyViewed.vue'

const router = useRouter()
const cart = useCartStore()

function changeQuantity(item, qty) {
  cart.updateQuantity(item.id, qty)
}

/**
 * 删除商品：删除后弹出"已删除「xxx」  撤销"，5 秒内可以撤销，
 * 撤销后商品回到原来的位置、数量不变（位置信息由 cart.removeItem 返回）
 */
function removeWithUndo(item) {
  const removed = cart.removeItem(item.id)
  if (!removed) return
  toast.undoable(`已删除「${item.title}」`, () => {
    if (cart.restoreItem(removed)) toast.success('已撤销删除')
  })
}

/** 数量减到 0 时先二次确认，确认后同样可以撤销 */
async function confirmRemove(item) {
  const ok = await confirmDialog(
    `商品数量已经是 1 件，确定要把「${item.title}」从购物车中删除吗？`,
    '删除商品',
  )
  if (ok) removeWithUndo(item)
}

/** 清空购物车：用 Element Plus 的 MessageBox 确认（不用浏览器自带的 window.confirm，样式统一） */
async function clearAll() {
  const ok = await confirmDialog(
    `确定要清空购物车吗？共 ${cart.kindCount} 种、${cart.totalCount} 件商品，清空后无法撤销。`,
    '清空购物车',
  )
  if (ok) {
    cart.clearCart()
    toast.success('购物车已清空')
  }
}

const subtotal = (item) => fromCents(multiplyCents(item.price, item.quantity))
</script>

<template>
  <div class="container page-section">
    <h1 class="page-title">我的购物车</h1>

    <EmptyState
      v-if="cart.isEmpty"
      class="mt"
      type="cart"
      title="购物车还是空的"
      description="去挑几件喜欢的商品吧，加入购物车的商品会自动保存，刷新页面也不会丢失"
    >
      <RouterLink to="/products" class="btn btn-primary">去逛逛</RouterLink>
      <RouterLink to="/favorites" class="btn btn-outline">看看我的收藏</RouterLink>
    </EmptyState>

    <section v-else class="cart-card card">
      <TransitionGroup tag="ul" name="row" class="cart-list">
        <li
          v-for="item in cart.items"
          :key="item.id"
          class="cart-row"
          :data-testid="`cart-row-${item.id}`"
        >
          <RouterLink :to="`/product/${item.id}`" class="row-image">
            <ProductImage :src="item.thumbnail" :alt="item.title" />
          </RouterLink>

          <div class="row-info">
            <RouterLink :to="`/product/${item.id}`" class="row-title">{{ item.title }}</RouterLink>
            <p class="row-category">{{ getCategoryName(item.category) }}</p>
          </div>

          <div class="row-price">
            <PriceText :value="item.price" size="md" />
            <small v-if="item.quantity > 1">小计 {{ formatPrice(subtotal(item)) }}</small>
          </div>

          <div class="row-qty">
            <QuantityStepper
              :model-value="item.quantity"
              :min="1"
              :max="item.stock"
              allow-underflow
              size="sm"
              @update:model-value="(q) => changeQuantity(item, q)"
              @underflow="confirmRemove(item)"
              @overflow="(max) => toast.warning(`该商品库存仅剩 ${max} 件`)"
            />
          </div>

          <button type="button" class="row-delete" @click="removeWithUndo(item)">删除</button>
        </li>
      </TransitionGroup>

      <footer class="cart-footer">
        <button type="button" class="clear-btn" @click="clearAll">
          <AppIcon name="trash" :size="15" /> 清空购物车
        </button>
        <div class="summary">
          <span class="count" data-testid="cart-total-count">共 {{ cart.totalCount }} 件商品</span>
          <span class="total" data-testid="cart-total-price">
            合计 <PriceText :value="cart.totalPrice" size="lg" />
          </span>
          <button
            type="button"
            class="btn btn-primary checkout-btn"
            @click="router.push('/checkout')"
          >
            模拟结算
          </button>
        </div>
      </footer>
    </section>

    <!-- 最近浏览：购物车为空或想再看看时，方便回到看过的商品 -->
    <RecentlyViewed />
  </div>
</template>

<style scoped>
.mt {
  margin-top: 20px;
}

.cart-card {
  margin-top: 18px;
  padding: 10px 27px 22px;
}

.cart-row {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr) 150px 160px 80px;
  align-items: center;
  gap: 30px;
  padding: 16px 0;
  border-bottom: 1px solid var(--color-border);
}

.row-image {
  display: block;
  width: 120px;
  height: 116px;
}

.row-image .product-image {
  width: 100%;
  height: 100%;
}

.row-image :deep(img) {
  padding: 8px;
}

.row-title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 18px;
  font-weight: 500;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  transition: color var(--transition-fast);
}

.row-title:hover {
  color: var(--color-primary);
}

.row-category {
  margin-top: 8px;
  color: var(--color-text-secondary);
}

.row-price {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.row-price small {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.row-qty {
  display: flex;
  justify-content: center;
}

.row-delete {
  justify-self: center;
  border: none;
  background: none;
  font-size: 16px;
  color: var(--color-price);
  transition: opacity var(--transition-fast);
}

.row-delete:hover {
  opacity: 0.7;
  text-decoration: underline;
}

.cart-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 22px;
}

.clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: none;
  color: var(--color-text-secondary);
  transition: color var(--transition-fast);
}

.clear-btn:hover {
  color: var(--color-danger);
}

.summary {
  display: flex;
  align-items: center;
  gap: 28px;
}

.count {
  font-size: 17px;
}

.total {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  font-size: 20px;
  color: var(--color-price);
}

.checkout-btn {
  min-width: 140px;
  height: 44px;
}

/* 删除行的过渡动画 */
.row-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}

.row-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.row-move {
  transition: transform 0.25s ease;
}

@media (max-width: 900px) {
  .cart-card {
    padding: 6px 16px 18px;
  }

  .cart-row {
    grid-template-columns: 88px minmax(0, 1fr) auto;
    grid-template-areas:
      'img info del'
      'img price qty';
    gap: 8px 14px;
  }

  .row-image {
    grid-area: img;
    width: 88px;
    height: 88px;
  }

  .row-info {
    grid-area: info;
  }

  .row-price {
    grid-area: price;
    align-items: flex-start;
  }

  .row-qty {
    grid-area: qty;
  }

  .row-delete {
    grid-area: del;
    align-self: start;
  }

  .row-title {
    font-size: 15px;
  }

  .summary {
    flex-wrap: wrap;
    gap: 12px 18px;
  }
}
</style>
