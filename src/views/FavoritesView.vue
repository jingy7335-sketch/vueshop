<script setup>
/**
 * 收藏夹页面：数据来自 favorites store（LocalStorage 持久化），不需要请求接口
 * 收藏时保存了商品快照（标题、价格、图片等），所以离线时也能正常显示
 */
import { useFavoritesStore } from '@/stores/favorites'
import { useCartStore } from '@/stores/cart'
import { toast, confirmDialog } from '@/utils/feedback'
import ProductGrid from '@/components/ProductGrid.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'

const favorites = useFavoritesStore()
const cart = useCartStore()

/** 一键把所有收藏加入购物车（每件 1 个，已达库存上限的跳过） */
function addAllToCart() {
  let added = 0
  let skipped = 0
  for (const item of favorites.sortedItems) {
    const res = cart.addItem(item, 1)
    if (res.ok) added++
    else skipped++
  }
  if (added)
    toast.success(
      `已将 ${added} 件收藏商品加入购物车${skipped ? `，${skipped} 件因库存不足跳过` : ''}`,
    )
  else toast.warning('收藏的商品都已达到库存上限')
}

async function clearAll() {
  const ok = await confirmDialog(`确定要清空全部 ${favorites.count} 件收藏吗？`, '清空收藏')
  if (ok) {
    favorites.clear()
    toast.success('收藏夹已清空')
  }
}
</script>

<template>
  <div class="container page-section">
    <header class="fav-header">
      <div>
        <h1 class="page-title">我的收藏</h1>
        <p class="sub">共 {{ favorites.count }} 件商品 · 收藏记录保存在本地浏览器中</p>
      </div>
      <div v-if="favorites.count" class="actions">
        <button type="button" class="btn btn-outline" @click="addAllToCart">
          <AppIcon name="cart" :size="16" /> 全部加入购物车
        </button>
        <button type="button" class="btn btn-ghost" @click="clearAll">
          <AppIcon name="trash" :size="16" /> 清空
        </button>
      </div>
    </header>

    <ProductGrid :products="favorites.sortedItems">
      <template #empty>
        <EmptyState
          type="favorite"
          title="还没有收藏任何商品"
          description="在商品卡片或详情页点击 ♡ 就能收藏，方便以后再来看"
        >
          <RouterLink to="/products" class="btn btn-primary">去逛逛</RouterLink>
        </EmptyState>
      </template>
    </ProductGrid>
  </div>
</template>

<style scoped>
.fav-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
}

.sub {
  margin-top: 6px;
  color: var(--color-text-secondary);
}

.actions {
  display: flex;
  gap: 8px;
}
</style>
