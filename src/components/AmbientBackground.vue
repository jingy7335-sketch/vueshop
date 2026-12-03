<script setup>
/**
 * 全站动态背景：页面顶部两团极淡的蓝 / 紫柔光缓慢漂移，再加一层向下渐隐的点阵。
 * - 只铺在页面最上方约 900px，往下自然消失，不干扰商品卡片的阅读；
 * - 动画只改变 transform，交给 GPU 合成；切到后台标签页时浏览器会自动暂停；
 * - 系统开启"减少动态效果"时柔光不再移动。
 */
</script>

<template>
  <div class="ambient-bg" aria-hidden="true">
    <span class="glow glow-blue" />
    <span class="glow glow-violet" />
    <span class="dots" />
  </div>
</template>

<style scoped>
.ambient-bg {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 900px;
  z-index: -1; /* 在 .app-layout 内部垫在所有内容下面 */
  overflow: hidden;
  pointer-events: none;
}

.glow {
  position: absolute;
  border-radius: 50%;
  will-change: transform;
}

.glow-blue {
  width: 1000px;
  height: 1000px;
  left: -280px;
  top: -520px;
  background: radial-gradient(circle, rgba(37, 99, 235, 0.16), transparent 62%);
  animation: glow-blue 26s ease-in-out infinite alternate;
}

.glow-violet {
  width: 900px;
  height: 900px;
  right: -300px;
  top: -380px;
  background: radial-gradient(circle, rgba(139, 92, 246, 0.11), transparent 62%);
  animation: glow-violet 32s ease-in-out infinite alternate;
}

@keyframes glow-blue {
  to {
    transform: translate(320px, 120px);
  }
}

@keyframes glow-violet {
  to {
    transform: translate(-300px, 160px);
  }
}

/* 点阵：每 24px 一个 1px 的蓝点，用 mask 让它从上到下逐渐消失 */
.dots {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(37, 99, 235, 0.16) 1px, transparent 1.5px);
  background-size: 24px 24px;
  -webkit-mask-image: linear-gradient(#000, transparent 560px);
  mask-image: linear-gradient(#000, transparent 560px);
}

@media (prefers-reduced-motion: reduce) {
  .glow {
    animation: none;
  }
}
</style>
