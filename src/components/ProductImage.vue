<script setup>
/**
 * 统一的商品图片组件 —— 全站所有商品图片都用它（卡片、详情大图与缩略图、搜索联想、购物车、结算页）
 *
 * - 地址：utils/image.js 的 imageCandidates 给出"依次尝试"的地址列表
 *   （本站有镜像就先用本站地址，没有才用 CDN，CDN 失败再换本站缩略图）；
 * - 加载中：骨架屏闪烁；有 placeholder（已缓存的缩略图）时先显示它（LQIP，先模糊后清晰）；
 * - 加载失败：自动换下一个地址再试，全部失败才显示"图片暂不可用"占位，
 *   失败时 <img> 会被移除，所以不会出现浏览器默认的破图图标；
 * - lazy：列表卡片懒加载；首屏大图、详情页缩略图传 :lazy="false"（loading="eager"）。
 */
import { computed, ref, watch } from 'vue'
import { imageCandidates, resolveImageUrl } from '@/utils/image'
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
// 正在尝试第几个地址
const attempt = ref(0)
// 最近一次加载成功的地址
let loadedSrc = ''

const candidates = computed(() => imageCandidates(props.src))
const currentSrc = computed(() => candidates.value[attempt.value] || '')

// 首选地址变了（换了一件商品，或数据源切换），从第一个地址重新开始。
// 如果新的首选地址就是正在显示的那张图，<img> 不会重新加载，直接保持"已加载"。
watch(
  () => candidates.value[0] || '',
  (first) => {
    attempt.value = 0
    status.value = !first ? 'error' : first === loadedSrc ? 'loaded' : 'loading'
  },
  { immediate: true },
)

function onLoad() {
  loadedSrc = currentSrc.value
  status.value = 'loaded'
}

// 当前地址加载失败（CDN 访问不到、断网）：还有备用地址就换下一个，都失败才显示占位
function onError() {
  if (attempt.value < candidates.value.length - 1) {
    attempt.value++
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
      @load="onLoad"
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
