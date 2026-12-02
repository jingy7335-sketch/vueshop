<script setup>
/**
 * 空状态：无搜索结果、购物车为空、收藏夹为空、404 等场景共用
 * 插图用内联 SVG 绘制，type 决定中间的图形
 */
defineProps({
  type: { type: String, default: 'search' }, // search | cart | favorite | notfound | box
  title: { type: String, default: '暂无数据' },
  description: { type: String, default: '' },
  showHome: { type: Boolean, default: true },
  compact: { type: Boolean, default: false },
})
</script>

<template>
  <div class="empty-state" :class="{ compact }" role="status">
    <svg class="illustration" viewBox="0 0 220 160" aria-hidden="true">
      <ellipse cx="110" cy="142" rx="72" ry="8" fill="#e8eef9" />
      <circle cx="110" cy="76" r="62" fill="#eaf1fe" />
      <circle cx="172" cy="30" r="6" fill="#dbe6fd" />
      <circle cx="44" cy="44" r="4" fill="#dbe6fd" />
      <circle cx="186" cy="96" r="3" fill="#bcd0f9" />

      <!-- 搜索无结果：放大镜 + 问号 -->
      <g v-if="type === 'search'">
        <rect
          x="64"
          y="40"
          width="70"
          height="86"
          rx="8"
          fill="#fff"
          stroke="#bcd0f9"
          stroke-width="2"
        />
        <path
          d="M76 58h46M76 72h34M76 86h40"
          stroke="#dbe6fd"
          stroke-width="5"
          stroke-linecap="round"
        />
        <circle cx="132" cy="92" r="22" fill="#fff" stroke="#2563eb" stroke-width="6" />
        <path d="m148 108 18 18" stroke="#2563eb" stroke-width="8" stroke-linecap="round" />
        <text x="132" y="100" text-anchor="middle" font-size="22" font-weight="700" fill="#2563eb">
          ?
        </text>
      </g>

      <!-- 购物车为空 -->
      <g v-else-if="type === 'cart'">
        <path
          d="M56 46h14l12 52h50l12-38H76"
          fill="none"
          stroke="#2563eb"
          stroke-width="6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path d="M84 60h56l-9 30H90Z" fill="#fff" />
        <circle cx="90" cy="114" r="7" fill="#2563eb" />
        <circle cx="128" cy="114" r="7" fill="#2563eb" />
        <path d="M100 74h22" stroke="#bcd0f9" stroke-width="5" stroke-linecap="round" />
      </g>

      <!-- 收藏为空：爱心 -->
      <g v-else-if="type === 'favorite'">
        <path
          d="M138 64c0-12-9-20-20-20-6 0-10 3-13 7-3-4-7-7-13-7-11 0-20 8-20 20 0 22 33 40 33 40s33-18 33-40Z"
          transform="translate(5 8)"
          fill="#fff"
          stroke="#2563eb"
          stroke-width="6"
          stroke-linejoin="round"
        />
        <path
          d="M95 72c0-6 4-10 10-10"
          stroke="#bcd0f9"
          stroke-width="5"
          stroke-linecap="round"
          fill="none"
        />
      </g>

      <!-- 404 -->
      <g v-else-if="type === 'notfound'">
        <text
          x="110"
          y="96"
          text-anchor="middle"
          font-size="52"
          font-weight="800"
          fill="#2563eb"
          letter-spacing="2"
        >
          404
        </text>
        <path d="M70 112h80" stroke="#bcd0f9" stroke-width="5" stroke-linecap="round" />
      </g>

      <!-- 通用：空盒子 -->
      <g v-else>
        <path
          d="M70 62 110 44l40 18v44l-40 18-40-18Z"
          fill="#fff"
          stroke="#2563eb"
          stroke-width="5"
          stroke-linejoin="round"
        />
        <path
          d="m70 62 40 18 40-18M110 80v44"
          fill="none"
          stroke="#2563eb"
          stroke-width="5"
          stroke-linejoin="round"
        />
      </g>
    </svg>

    <h3 class="title">{{ title }}</h3>
    <p v-if="description" class="description">{{ description }}</p>

    <div class="actions">
      <slot>
        <RouterLink v-if="showHome" to="/" class="btn btn-primary">返回首页</RouterLink>
      </slot>
    </div>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 56px 24px 64px;
  text-align: center;
  background: var(--color-card);
  border-radius: var(--radius-card);
}

.empty-state.compact {
  padding: 32px 16px 40px;
}

.illustration {
  width: 220px;
  height: 160px;
  margin-bottom: 12px;
}

.compact .illustration {
  width: 160px;
  height: 116px;
}

.title {
  font-size: 18px;
  font-weight: 500;
  color: var(--color-text);
}

.description {
  max-width: 420px;
  margin-top: 8px;
  color: var(--color-text-secondary);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
}

.actions:empty {
  display: none;
}
</style>
