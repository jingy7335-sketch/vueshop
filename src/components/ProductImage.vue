<script setup>
/**
 * 商品图片：浅蓝底 + 懒加载 + 加载淡入 + 加载失败显示占位图标
 * 离线演示时 CDN 图片可能加载不出来，占位图标保证页面依然整齐（风格与示意图一致）
 */
import { ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  lazy: { type: Boolean, default: true },
  iconSize: { type: Number, default: 32 },
})

// loading → loaded / error
const status = ref('loading')
watch(
  () => props.src,
  (src) => {
    status.value = src ? 'loading' : 'error'
  },
  { immediate: true },
)
</script>

<template>
  <div class="product-image" :class="`is-${status}`">
    <img
      v-if="src && status !== 'error'"
      :src="src"
      :alt="alt"
      :loading="lazy ? 'lazy' : 'eager'"
      decoding="async"
      @load="status = 'loaded'"
      @error="status = 'error'"
    />
    <div v-if="status !== 'loaded'" class="placeholder" aria-hidden="true">
      <AppIcon
        :name="status === 'error' ? 'image' : 'package'"
        :size="iconSize"
        :stroke-width="1.5"
      />
    </div>
  </div>
</template>

<style scoped>
.product-image {
  position: relative;
  overflow: hidden;
  background: var(--color-primary-light);
  border-radius: var(--radius-lg);
}

.product-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition:
    opacity 0.35s ease,
    transform 0.4s var(--ease-out);
}

.product-image.is-loaded img {
  opacity: 1;
}

.placeholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--color-primary);
}

/* 加载中：浅色光带从左到右扫过 */
.is-loading .placeholder {
  color: #b9cdf8;
  background: linear-gradient(
    100deg,
    transparent 30%,
    rgba(255, 255, 255, 0.55) 50%,
    transparent 70%
  );
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}

@keyframes shimmer {
  from {
    background-position: 150% 0;
  }
  to {
    background-position: -50% 0;
  }
}
</style>
