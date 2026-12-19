<script setup>
/**
 * 统一的商品图片组件 —— 全站所有商品图片都用它（卡片、详情大图与缩略图、搜索联想、购物车、结算页）
 *
 * - 地址：交给 utils/image.js 的 resolveImageUrl 决定用 CDN 还是本地图片（离线 / 降级时用本地）；
 * - 加载中：骨架屏闪烁；有 placeholder（已缓存的缩略图）时先显示它（LQIP，先模糊后清晰）；
 * - 加载失败：CDN 图片先自动改试本地图片，仍然失败才显示"图片暂不可用"占位，
 *   失败时 <img> 会被移除，所以不会出现浏览器默认的破图图标；
 * - lazy：列表卡片懒加载；首屏大图、详情页缩略图传 :lazy="false"（loading="eager"）。
 */
import { computed, ref, watch } from 'vue'
import { resolveImageUrl, toLocalImageUrl } from '@/utils/image'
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
// 第一次失败后改用的本地地址；为空表示还没有切换
const fallbackSrc = ref('')

const primarySrc = computed(() => resolveImageUrl(props.src))
const currentSrc = computed(() => fallbackSrc.value || primarySrc.value)

watch(
  primarySrc,
  (src) => {
    fallbackSrc.value = ''
    status.value = src ? 'loading' : 'error'
  },
  { immediate: true },
)

function onError() {
  const local = toLocalImageUrl(props.src)
  // CDN 图片加载失败（断网 / CDN 被墙）：还没试过本地图片就换成本地图片再试一次
  if (!fallbackSrc.value && local !== currentSrc.value) {
    fallbackSrc.value = local
    status.value = 'loading'
    return
  }
  status.value = 'error'
}

const lqipStyle = computed(() =>
  props.placeholder ? { '--lqip': `url("${resolveImageUrl(props.placeholder)}")` } : undefined,
)
</script>

<template>
  <div class="product-image" :class="`is-${status}`">
    <img
      v-if="currentSrc && status !== 'error'"
      :key="currentSrc"
      :src="currentSrc"
      :alt="alt"
      :loading="lazy ? 'lazy' : 'eager'"
      decoding="async"
      @load="status = 'loaded'"
      @error="onError"
    />
    <div
      v-if="status !== 'loaded'"
      class="placeholder"
      :class="{ lqip: placeholder && status === 'loading' }"
      :style="lqipStyle"
      :aria-hidden="status !== 'error'"
      :role="status === 'error' ? 'img' : undefined"
      :aria-label="status === 'error' ? `${alt} 图片暂不可用` : undefined"
    >
      <template v-if="status === 'error'">
        <AppIcon name="image" :size="iconSize" :stroke-width="1.5" />
        <span class="fail-text">图片暂不可用</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.product-image {
  position: relative;
  overflow: hidden;
  container-type: inline-size; /* 让"图片暂不可用"文字按图片区域大小决定是否显示 */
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
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--color-text-placeholder);
}

/* 加载中：骨架屏闪烁（和 Skeleton 组件同一套颜色） */
.is-loading .placeholder {
  background: linear-gradient(90deg, #e8eefa 25%, #d9e4f8 37%, #e8eefa 63%);
  background-size: 400% 100%;
  animation: image-skeleton 1.4s ease infinite;
}

/* 有低清占位图时：直接显示占位图，不显示闪烁 */
.is-loading .placeholder.lqip {
  background: var(--lqip) center / contain no-repeat content-box;
  animation: none;
}

/* 加载失败：浅灰底 + 图标，图片区域足够大时再显示文字 */
.is-error .placeholder {
  background: #f1f4f9;
}

.fail-text {
  display: none;
  font-size: 12px;
  line-height: 1.2;
}

@container (min-width: 96px) {
  .fail-text {
    display: block;
  }
}

@keyframes image-skeleton {
  from {
    background-position: 100% 50%;
  }
  to {
    background-position: 0 50%;
  }
}
</style>
