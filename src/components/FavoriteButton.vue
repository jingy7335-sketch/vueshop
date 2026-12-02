<script setup>
/**
 * 收藏按钮：商品卡片（图标样式）和详情页（"♡ 收藏"文字样式）共用
 */
import { computed, ref } from 'vue'
import { useFavoritesStore } from '@/stores/favorites'
import { toast } from '@/utils/feedback'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  product: { type: Object, required: true },
  variant: { type: String, default: 'icon' }, // icon | text
})

const favorites = useFavoritesStore()
const active = computed(() => favorites.isFavorite(props.product.id))
const popping = ref(false)

function toggle() {
  const nowActive = favorites.toggle(props.product)
  toast.success(nowActive ? '已加入收藏' : '已取消收藏')
  // 收藏时播放一次"弹跳"动画
  if (nowActive) {
    popping.value = false
    requestAnimationFrame(() => (popping.value = true))
  }
}
</script>

<template>
  <button
    type="button"
    class="favorite-button"
    :class="[`is-${variant}`, { active, popping }]"
    :aria-pressed="active"
    :aria-label="active ? '取消收藏' : '收藏'"
    :title="active ? '取消收藏' : '收藏'"
    @click.stop.prevent="toggle"
    @animationend="popping = false"
  >
    <AppIcon name="heart" :size="variant === 'text' ? 20 : 18" :filled="active" />
    <span v-if="variant === 'text'">{{ active ? '已收藏' : '收藏' }}</span>
  </button>
</template>

<style scoped>
.favorite-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.favorite-button.active {
  color: var(--color-price);
}

.is-icon {
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

.is-icon:hover {
  color: var(--color-price);
  transform: scale(1.08);
}

.is-text {
  height: 52px;
  padding: 0 14px;
  font-size: 17px;
  color: var(--color-text);
  border-radius: 12px;
}

.is-text:hover {
  color: var(--color-price);
  background: #fdf1ee;
}

.is-text.active {
  color: var(--color-price);
}

.popping :deep(.app-icon) {
  animation: heart-pop 0.45s var(--ease-out);
}

@keyframes heart-pop {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(1.35);
  }
  100% {
    transform: scale(1);
  }
}
</style>
