<script setup>
/**
 * 顶栏：左侧 VueShop 标识，中间导航，右侧搜索框（布局与示意图一致）
 * 购物车数量变化时，"(n)" 角标播放一次跳动动画
 */
import { ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { useFavoritesStore } from '@/stores/favorites'
import { formatBadgeCount } from '@/utils/format'
import SearchBox from './SearchBox.vue'
import AppIcon from './AppIcon.vue'

const route = useRoute()
const cart = useCartStore()
const favorites = useFavoritesStore()

/**
 * 导航高亮规则：用路径前缀判断，
 * 这样 /category/laptops、/category/tablets 都会高亮"分类浏览"，结算页高亮"购物车"
 */
const navItems = [
  { to: '/', label: '首页', match: (p) => p === '/' },
  { to: '/products', label: '全部商品', match: (p) => p.startsWith('/products') },
  { to: '/category', label: '分类浏览', match: (p) => p.startsWith('/category') },
  { to: '/cart', label: '购物车', match: (p) => p === '/cart' || p === '/checkout', isCart: true },
]
const isActive = (item) => item.match(route.path)

// 角标跳动：总件数变化时重新触发 CSS 动画
const bump = ref(false)
watch(
  () => cart.totalCount,
  (now, before) => {
    if (now === before) return
    bump.value = false
    requestAnimationFrame(() => (bump.value = true))
  },
)

const favoriteActive = computed(() => route.path === '/favorites')
</script>

<template>
  <header class="app-header">
    <div class="container header-inner">
      <RouterLink to="/" class="logo" aria-label="VueShop 首页">VueShop</RouterLink>

      <nav class="nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: isActive(item) }"
          :aria-current="isActive(item) ? 'page' : undefined"
        >
          {{ item.label }}
          <span
            v-if="item.isCart"
            class="cart-count"
            :class="{ bump, 'has-items': cart.totalCount > 0 }"
            data-testid="cart-count"
            @animationend="bump = false"
          >
            ({{ cart.badgeText }})
          </span>
        </RouterLink>
      </nav>

      <div class="header-right">
        <SearchBox />
        <RouterLink
          to="/favorites"
          class="fav-link"
          :class="{ active: favoriteActive }"
          :aria-label="`我的收藏（${favorites.count}）`"
          title="我的收藏"
        >
          <AppIcon name="heart" :size="20" :filled="favoriteActive" />
          <span v-if="favorites.count" class="fav-badge">{{
            formatBadgeCount(favorites.count)
          }}</span>
        </RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  /* 页面切换动画中顶栏单独成层，不跟着整页淡入淡出 */
  view-transition-name: site-header;
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: saturate(180%) blur(8px);
  box-shadow: var(--shadow-header);
}

.header-inner {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  height: var(--header-height);
}

.logo {
  justify-self: start;
  font-size: 30px;
  font-weight: 500;
  letter-spacing: 0.2px;
  color: var(--color-primary);
}

.nav {
  display: flex;
  align-items: center;
  gap: 8px;
}

.nav-link {
  position: relative;
  padding: 8px 14px;
  font-size: 18px;
  color: var(--color-text-regular);
  border-radius: var(--radius-md);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.nav-link:hover {
  color: var(--color-primary);
}

/* 当前页面：蓝色文字 + 底部短横线 */
.nav-link.active {
  color: var(--color-primary);
  font-weight: 500;
}

.nav-link::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 0;
  width: 20px;
  height: 3px;
  border-radius: 2px;
  background: var(--color-primary);
  transform: translateX(-50%) scaleX(0);
  transition: transform var(--transition);
}

.nav-link.active::after {
  transform: translateX(-50%) scaleX(1);
}

.cart-count {
  display: inline-block;
  font-variant-numeric: tabular-nums;
}

.cart-count.bump {
  animation: badge-bump 0.5s var(--ease-out);
}

@keyframes badge-bump {
  0% {
    transform: scale(1);
  }
  30% {
    transform: scale(1.45) translateY(-3px);
    color: var(--color-price);
  }
  60% {
    transform: scale(0.92);
  }
  100% {
    transform: scale(1);
  }
}

.header-right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.fav-link {
  position: relative;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-lg);
  color: var(--color-text-secondary);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.fav-link:hover,
.fav-link.active {
  color: var(--color-price);
  background: #fdf1ee;
}

.fav-badge {
  position: absolute;
  top: 4px;
  right: 2px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  border: 2px solid #fff;
  background: var(--color-price);
  color: #fff;
  font-size: 11px;
  line-height: 14px;
  text-align: center;
}

@media (max-width: 1100px) {
  .nav-link {
    padding: 8px 10px;
    font-size: 16px;
  }
}

/* 窄屏：logo + 导航一行，搜索框单独一行 */
@media (max-width: 900px) {
  .header-inner {
    grid-template-columns: auto 1fr;
    row-gap: 10px;
    height: auto;
    padding-top: 12px;
    padding-bottom: 12px;
  }

  .logo {
    font-size: 24px;
  }

  .nav {
    justify-self: end;
    overflow-x: auto;
  }

  .header-right {
    grid-column: 1 / -1;
  }
}

@media (max-width: 560px) {
  .header-inner {
    grid-template-columns: 1fr;
  }

  .nav {
    justify-self: start;
    gap: 0;
  }

  .nav-link {
    font-size: 15px;
    padding: 6px 8px;
  }
}
</style>
