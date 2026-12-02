<script setup>
/**
 * 通用线性图标组件（手写 SVG，不依赖图标库）
 * 用法：<AppIcon name="cart" :size="20" />，filled 为 true 时填充（实心爱心、实心星星）
 */
import { computed } from 'vue'

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 18 },
  strokeWidth: { type: [Number, String], default: 2 },
  filled: { type: Boolean, default: false },
})

// 每个图标由若干 SVG 元素组成：[标签名, 属性]
const ICONS = {
  search: [
    ['circle', { cx: 11, cy: 11, r: 7 }],
    ['path', { d: 'm20 20-3.6-3.6' }],
  ],
  cart: [
    ['circle', { cx: 9, cy: 20, r: 1.3 }],
    ['circle', { cx: 18, cy: 20, r: 1.3 }],
    ['path', { d: 'M2.5 3h2.2l2.4 11.4a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 1.9-1.5L21.5 8H6' }],
  ],
  heart: [
    [
      'path',
      {
        d: 'M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3C14.7 3 13.5 3.5 12 5c-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z',
      },
    ],
  ],
  star: [
    [
      'path',
      { d: 'm12 2.8 2.8 5.7 6.3.9-4.6 4.4 1.1 6.3L12 17.1l-5.6 3 1.1-6.3L2.9 9.4l6.3-.9L12 2.8Z' },
    ],
  ],
  minus: [['path', { d: 'M5 12h14' }]],
  plus: [['path', { d: 'M5 12h14M12 5v14' }]],
  close: [['path', { d: 'M18 6 6 18M6 6l12 12' }]],
  check: [['path', { d: 'M20 6 9 17l-5-5' }]],
  'check-circle': [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'm8 12 2.8 2.8L16.5 9' }],
  ],
  'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
  'chevron-right': [['path', { d: 'm9 18 6-6-6-6' }]],
  'chevron-down': [['path', { d: 'm6 9 6 6 6-6' }]],
  'arrow-up': [['path', { d: 'm5 12 7-7 7 7M12 19V5' }]],
  trash: [
    [
      'path',
      { d: 'M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M9 6V4h6v2M10 11v6M14 11v6' },
    ],
  ],
  refresh: [['path', { d: 'M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5' }]],
  alert: [
    ['circle', { cx: 12, cy: 12, r: 10 }],
    ['path', { d: 'M12 7.5v5M12 16.5h.01' }],
  ],
  'wifi-off': [
    [
      'path',
      {
        d: 'M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5a15 15 0 0 1 11.3 3.8M16.9 11.3a10 10 0 0 1 2.2 1.7M5 13a10 10 0 0 1 5.2-2.8M12 20h.01',
      },
    ],
  ],
  package: [
    ['path', { d: 'M21 8 12 3 3 8v8l9 5 9-5V8Z' }],
    ['path', { d: 'm3 8 9 5 9-5M12 13v8' }],
  ],
  image: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }],
    ['circle', { cx: 9, cy: 9, r: 2 }],
    ['path', { d: 'm21 15-4-4L6 21' }],
  ],
  truck: [
    ['path', { d: 'M14 17V6H2v11h2M14 17H9M14 9h4l4 4v4h-2' }],
    ['circle', { cx: 6.5, cy: 17.5, r: 2 }],
    ['circle', { cx: 17.5, cy: 17.5, r: 2 }],
  ],
  shield: [
    ['path', { d: 'M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z' }],
    ['path', { d: 'm9 12 2 2 4-4' }],
  ],
  'rotate-ccw': [['path', { d: 'M3 12a9 9 0 1 0 2.6-6.4L3 8M3 3v5h5' }]],
  home: [['path', { d: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z' }]],
  grid: [
    ['rect', { x: 3, y: 3, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 14, y: 3, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 3, y: 14, width: 7, height: 7, rx: 1.5 }],
    ['rect', { x: 14, y: 14, width: 7, height: 7, rx: 1.5 }],
  ],
  filter: [['path', { d: 'M3 5h18l-7 8.5V20l-4-2v-4.5L3 5Z' }]],
  sort: [['path', { d: 'M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4' }]],
  receipt: [
    ['path', { d: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2V3Z' }],
    ['path', { d: 'M9 8h6M9 12h6' }],
  ],
  user: [
    ['circle', { cx: 12, cy: 8, r: 4 }],
    ['path', { d: 'M4 21a8 8 0 0 1 16 0' }],
  ],
  database: [
    ['ellipse', { cx: 12, cy: 5, rx: 8, ry: 3 }],
    ['path', { d: 'M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3' }],
  ],
}

const elements = computed(() => ICONS[props.name] || [])
</script>

<template>
  <svg
    class="app-icon"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    :fill="filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    :stroke-width="strokeWidth"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <template v-for="([tag, attrs], i) in elements" :key="i">
      <path v-if="tag === 'path'" v-bind="attrs" />
      <circle v-else-if="tag === 'circle'" v-bind="attrs" />
      <rect v-else-if="tag === 'rect'" v-bind="attrs" />
      <ellipse v-else-if="tag === 'ellipse'" v-bind="attrs" />
    </template>
  </svg>
</template>

<style scoped>
.app-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
