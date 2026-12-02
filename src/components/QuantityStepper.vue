<script setup>
/**
 * 数量选择器：− 数量 +
 * - 数量限制在 [min, max] 之间（max 一般是库存）
 * - allowUnderflow：购物车里数量为 1 时再点 −，不直接禁用，而是触发 underflow 事件，
 *   由购物车页弹出"是否删除"的二次确认
 * - 超过库存时触发 overflow 事件，由父组件给出"库存不足"提示
 */
import AppIcon from './AppIcon.vue'

const props = defineProps({
  modelValue: { type: Number, default: 1 },
  min: { type: Number, default: 1 },
  max: { type: Number, default: Infinity },
  disabled: { type: Boolean, default: false },
  allowUnderflow: { type: Boolean, default: false },
  size: { type: String, default: 'md' }, // md | sm
})
const emit = defineEmits(['update:modelValue', 'underflow', 'overflow'])

function decrease() {
  if (props.modelValue <= props.min) {
    if (props.allowUnderflow) emit('underflow')
    return
  }
  emit('update:modelValue', props.modelValue - 1)
}

function increase() {
  if (props.modelValue >= props.max) {
    emit('overflow', props.max)
    return
  }
  emit('update:modelValue', props.modelValue + 1)
}

/** 手动输入数字：非法值恢复原值，超出范围自动修正 */
function onInput(e) {
  const text = String(e.target.value).trim()
  // 注意：Number('') 的结果是 0，如果不单独判断，清空输入框会被当成"数量改为 0"而弹出删除确认
  const raw = text === '' ? NaN : Math.floor(Number(text))
  let next = props.modelValue
  if (Number.isFinite(raw)) {
    if (raw < props.min) {
      if (props.allowUnderflow) emit('underflow')
      next = props.allowUnderflow ? props.modelValue : props.min
    } else if (raw > props.max) {
      emit('overflow', props.max)
      next = props.max
    } else {
      next = raw
    }
  }
  // 如果数值没变，Vue 不会重新渲染输入框，所以手动把显示值改回来
  e.target.value = String(next)
  if (next !== props.modelValue) emit('update:modelValue', next)
}
</script>

<template>
  <div class="stepper" :class="[`stepper-${size}`, { disabled }]">
    <button
      type="button"
      class="step-btn"
      :disabled="disabled || (!allowUnderflow && modelValue <= min)"
      aria-label="减少数量"
      @click="decrease"
    >
      <AppIcon name="minus" :size="14" />
    </button>
    <input
      class="step-input"
      :value="modelValue"
      :disabled="disabled"
      inputmode="numeric"
      aria-label="购买数量"
      @change="onInput"
      @keydown.enter="$event.target.blur()"
    />
    <button
      type="button"
      class="step-btn"
      :class="{ 'at-max': modelValue >= max }"
      :disabled="disabled"
      aria-label="增加数量"
      @click="increase"
    >
      <AppIcon name="plus" :size="14" />
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: #fff;
  overflow: hidden;
}

.step-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: none;
  background: transparent;
  color: var(--color-text-regular);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.step-btn:hover:not(:disabled):not(.at-max) {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.step-btn:disabled,
.step-btn.at-max {
  color: var(--color-border-strong);
}

.step-btn:disabled {
  cursor: not-allowed;
}

.step-input {
  width: 48px;
  height: 34px;
  border: none;
  border-left: 1px solid var(--color-border);
  border-right: 1px solid var(--color-border);
  text-align: center;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  outline: none;
}

.step-input:focus {
  background: var(--color-primary-light);
}

.stepper-sm .step-btn {
  width: 30px;
  height: 30px;
}

.stepper-sm .step-input {
  width: 42px;
  height: 30px;
  font-size: 14px;
}

.stepper.disabled {
  opacity: 0.55;
}
</style>
