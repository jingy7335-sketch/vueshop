<script setup>
/**
 * 商品图片：浅蓝底 + 懒加载 + 加载淡入 + 加载失败显示占位图标
 * 离线演示时 CDN 图片可能加载不出来，占位图标保证页面依然整齐（风格与示意图一致）
 *
 * placeholder（可选）：大图加载完成前先显示的低清图（通常是已经缓存的缩略图），
 * 这种"先模糊后清晰"的做法叫 LQIP（Low Quality Image Placeholder），避免大图区域长时间空白。
 */
import { computed, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  lazy: { type: Boolean, default: true },
  iconSize: { type: Number, default: 32 },
  placeholder: { type: String, default: '' },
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

const lqipStyle = computed(() =>
  props.placeholder ? { '--lqip': `url("${props.placeholder}")` } : undefined,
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
    <div
      v-if="status !== 'loaded'"
      class="placeholder"
      :class="{ lqip: placeholder && status === 'loading' }"
      :style="lqipStyle"
      aria-hidden="true"
    >
      <AppIcon
        v-if="!(placeholder && status === 'loading')"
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

/* 有低清占位图时：直接显示占位图，不显示光带 */
.is-loading .placeholder.lqip {
  background: var(--lqip) center / contain no-repeat content-box;
  animation: none;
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
