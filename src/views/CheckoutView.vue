<script setup>
/**
 * 模拟结算 / 订单确认页
 * 1. 展示购物车商品清单和金额汇总
 * 2. 填写收货信息，失焦时逐项校验，提交时整体校验
 * 3. 提交：调用 POST /carts/add（DummyJSON 的模拟写入接口，不会真的保存），
 *    成功后生成订单号、清空购物车，显示"提交成功"
 * 本页不涉及任何真实支付。
 *
 * 成功页只在刚提交完订单时显示：
 * - 提交成功后地址变成 /checkout?order=订单号，成功页有了自己的地址；
 * - 在成功页上再打开 /checkout（地址里没有 order）→ onBeforeRouteUpdate 清除订单状态，购物车为空就跳回购物车；
 * - 离开本页时组件被销毁（结算页不在 KeepAlive 缓存列表里），订单状态随之清除。
 *   （不在离开前手动清空：那样页面切换动画开始前成功页会先闪成"购物车为空"）
 *   之后再访问 /checkout，由路由守卫 beforeEnter 判断购物车为空并跳转（见 router/index.js）。
 */
import { reactive, ref, nextTick } from 'vue'
import { useRouter, onBeforeRouteUpdate } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { submitOrder } from '@/api/cart'
import { checkoutRules, validateForm } from '@/utils/validate'
import { createOrderNo, formatPrice, fromCents, multiplyCents } from '@/utils/format'
import { toast } from '@/utils/feedback'
import { EMPTY_CART_MESSAGE } from '@/utils/constants'
import ProductImage from '@/components/ProductImage.vue'
import PriceText from '@/components/PriceText.vue'
import EmptyState from '@/components/EmptyState.vue'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const cart = useCartStore()

const FIELDS = [
  { key: 'name', label: '收货人', placeholder: '请输入收货人姓名', maxlength: 20, required: true },
  {
    key: 'phone',
    label: '手机号码',
    placeholder: '11 位手机号',
    maxlength: 11,
    required: true,
    inputmode: 'numeric',
  },
  {
    key: 'region',
    label: '所在地区',
    placeholder: '如：广东省 广州市 海珠区',
    maxlength: 40,
    required: true,
  },
  {
    key: 'address',
    label: '详细地址',
    placeholder: '街道、门牌号等',
    maxlength: 80,
    required: true,
  },
  {
    key: 'remark',
    label: '订单备注',
    placeholder: '选填，最多 100 字',
    maxlength: 100,
    required: false,
  },
]

const form = reactive({ name: '', phone: '', region: '', address: '', remark: '' })
const errors = reactive({ name: '', phone: '', region: '', address: '', remark: '' })
const fieldRefs = {}

const submitting = ref(false)
/** 提交成功后的订单信息；有值时显示"提交成功"界面 */
const order = ref(null)

/** 单个字段校验（输入框失焦时调用） */
function validateField(key) {
  errors[key] = checkoutRules[key](form[key])
}

/** 已经显示错误的字段，用户修改时实时重新校验，错误提示及时消失 */
function onInput(key) {
  if (errors[key]) validateField(key)
}

async function submit() {
  const result = validateForm(form)
  for (const key of Object.keys(errors)) errors[key] = result.errors[key] || ''
  if (!result.valid) {
    toast.warning('请检查并完善收货信息')
    // 聚焦第一个出错的输入框
    const first = FIELDS.find((f) => errors[f.key])
    await nextTick()
    fieldRefs[first.key]?.focus()
    return
  }

  submitting.value = true
  try {
    // 先保存一份快照：提交成功后购物车会被清空，但成功页还要显示商品信息
    const snapshot = {
      items: cart.items.map((i) => ({ ...i })),
      totalCount: cart.totalCount,
      totalPrice: cart.totalPrice,
    }
    const res = await submitOrder(cart.items)
    order.value = {
      ...snapshot,
      orderNo: createOrderNo(res?.id),
      cartId: res?.id,
      receiver: { ...form },
    }
    cart.clearCart()
    // 给成功页一个单独的地址，之后在成功页上再打开 /checkout 才能被识别为"重新进入"
    router.replace({ query: { order: order.value.orderNo } })
    toast.success('订单提交成功')
    console.info(
      `[VueShop] 订单 ${order.value.orderNo} 通过 DummyJSON POST /carts/add 模拟提交，接口返回购物车编号 #${res?.id}`,
      res,
    )
    window.scrollTo({ top: 0 })
  } catch (e) {
    toast.error(`订单提交失败：${e.message}`)
  } finally {
    submitting.value = false
  }
}

// 在成功页上再次打开 /checkout（同一个页面，只是地址里没有 order 参数）：清除上一单
onBeforeRouteUpdate((to) => {
  if (order.value && to.query.order !== order.value.orderNo) {
    order.value = null
    if (cart.isEmpty) {
      toast.warning(EMPTY_CART_MESSAGE)
      return { name: 'cart' }
    }
  }
})

const lineTotal = (item) => fromCents(multiplyCents(item.price, item.quantity))
</script>

<template>
  <div class="container page-section">
    <!-- 步骤条 -->
    <ol class="steps" aria-label="下单步骤">
      <li class="step done">
        <span class="num"><AppIcon name="check" :size="14" /></span>购物车
      </li>
      <li class="line" :class="{ done: true }" />
      <li class="step" :class="order ? 'done' : 'current'">
        <span class="num"
          ><AppIcon v-if="order" name="check" :size="14" /><template v-else>2</template></span
        >
        确认订单
      </li>
      <li class="line" :class="{ done: order }" />
      <li class="step" :class="{ current: order }"><span class="num">3</span>提交成功</li>
    </ol>

    <!-- ① 提交成功 -->
    <section v-if="order" class="success card" data-testid="order-success">
      <div class="success-icon"><AppIcon name="check-circle" :size="56" :stroke-width="1.6" /></div>
      <h1 class="success-title">订单提交成功</h1>
      <p class="order-no">
        订单号：<strong data-testid="order-no">{{ order.orderNo }}</strong>
      </p>

      <dl class="order-info">
        <dt>收货人</dt>
        <dd>{{ order.receiver.name }}<span class="gap" />{{ order.receiver.phone }}</dd>
        <dt>收货地址</dt>
        <dd>{{ order.receiver.region }} {{ order.receiver.address }}</dd>
        <dt>商品</dt>
        <dd>{{ order.items.length }} 种，共 {{ order.totalCount }} 件</dd>
        <dt>订单金额</dt>
        <dd><PriceText :value="order.totalPrice" size="md" /></dd>
      </dl>

      <p class="mock-note">
        <AppIcon name="alert" :size="15" />
        <span>
          本订单通过 DummyJSON 的 <code>POST /carts/add</code> 接口模拟提交（返回购物车编号 #{{
            order.cartId
          }}），服务器不会真正保存数据，也不涉及真实支付。
        </span>
      </p>

      <div class="success-actions">
        <RouterLink to="/products" class="btn btn-primary">继续购物</RouterLink>
        <RouterLink to="/" class="btn btn-outline">返回首页</RouterLink>
      </div>
    </section>

    <!-- 购物车在别的标签页被清空了 -->
    <EmptyState
      v-else-if="cart.isEmpty"
      type="cart"
      title="购物车是空的"
      description="没有可以结算的商品"
    >
      <RouterLink to="/products" class="btn btn-primary">去逛逛</RouterLink>
    </EmptyState>

    <!-- ② 填写订单 -->
    <div v-else class="checkout-grid">
      <form class="card form-card" novalidate @submit.prevent="submit">
        <h2 class="card-title"><AppIcon name="user" :size="18" /> 收货信息</h2>

        <div v-for="f in FIELDS" :key="f.key" class="field" :class="{ 'has-error': errors[f.key] }">
          <label :for="`field-${f.key}`" class="field-label">
            <span v-if="f.required" class="required">*</span>{{ f.label }}
          </label>
          <div class="field-control">
            <textarea
              v-if="f.key === 'remark'"
              :id="`field-${f.key}`"
              :ref="(el) => (fieldRefs[f.key] = el)"
              v-model="form[f.key]"
              class="input textarea"
              :class="{ 'is-error': errors[f.key] }"
              :placeholder="f.placeholder"
              :maxlength="f.maxlength"
              rows="3"
              @blur="validateField(f.key)"
              @input="onInput(f.key)"
            />
            <input
              v-else
              :id="`field-${f.key}`"
              :ref="(el) => (fieldRefs[f.key] = el)"
              v-model.trim="form[f.key]"
              class="input"
              :class="{ 'is-error': errors[f.key] }"
              :placeholder="f.placeholder"
              :maxlength="f.maxlength"
              :inputmode="f.inputmode"
              :data-testid="`field-${f.key}`"
              @blur="validateField(f.key)"
              @input="onInput(f.key)"
            />
            <Transition name="err">
              <p v-if="errors[f.key]" class="error-text" role="alert">{{ errors[f.key] }}</p>
            </Transition>
          </div>
        </div>

        <div class="form-footer">
          <RouterLink to="/cart" class="btn btn-ghost">
            <AppIcon name="chevron-left" :size="16" /> 返回购物车
          </RouterLink>
          <button
            type="submit"
            class="btn btn-primary btn-lg"
            :disabled="submitting"
            data-testid="submit-order"
          >
            <span v-if="submitting" class="spinner" />
            {{ submitting ? '正在提交…' : '提交订单' }}
          </button>
        </div>
      </form>

      <aside class="card summary-card">
        <h2 class="card-title"><AppIcon name="receipt" :size="18" /> 订单摘要</h2>
        <ul class="summary-list">
          <li v-for="item in cart.items" :key="item.id" class="summary-item">
            <ProductImage
              class="summary-thumb"
              :src="item.thumbnail"
              :alt="item.title"
              :icon-size="18"
            />
            <div class="summary-info">
              <p class="summary-title">{{ item.title }}</p>
              <p class="summary-meta">{{ formatPrice(item.price) }} × {{ item.quantity }}</p>
            </div>
            <span class="summary-line">{{ formatPrice(lineTotal(item)) }}</span>
          </li>
        </ul>
        <dl class="amounts">
          <dt>商品件数</dt>
          <dd>{{ cart.totalCount }} 件</dd>
          <dt>商品金额</dt>
          <dd>{{ formatPrice(cart.totalPrice) }}</dd>
          <dt>运费</dt>
          <dd>{{ formatPrice(0) }}（演示免运费）</dd>
        </dl>
        <div class="pay-total">
          <span>应付金额</span>
          <PriceText :value="cart.totalPrice" size="lg" data-testid="checkout-total" />
        </div>
        <p class="tip">提交订单为模拟操作，不会产生真实扣款</p>
      </aside>
    </div>
  </div>
</template>

<style scoped>
/* ---------- 步骤条 ---------- */
.steps {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-bottom: 28px;
}

.step {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--color-text-placeholder);
  font-size: 15px;
  white-space: nowrap;
}

.num {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 2px solid currentColor;
  font-size: 13px;
  font-weight: 600;
}

.step.done {
  color: var(--color-primary);
}

.step.done .num {
  color: #fff;
  border-color: var(--color-primary);
  background: var(--color-primary);
}

.step.current {
  color: var(--color-text);
  font-weight: 500;
}

.step.current .num {
  color: var(--color-primary);
}

.line {
  width: 80px;
  height: 2px;
  border-radius: 1px;
  background: var(--color-border);
}

.line.done {
  background: var(--color-primary);
}

/* ---------- 两栏布局 ---------- */
.checkout-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: var(--grid-gap);
  align-items: start;
}

.form-card,
.summary-card {
  padding: 26px 28px;
}

.summary-card {
  position: sticky;
  top: calc(var(--header-height) + 20px);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 22px;
  font-size: 18px;
  font-weight: 500;
}

.card-title .app-icon {
  color: var(--color-primary);
}

/* ---------- 表单 ---------- */
.field {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  margin-bottom: 6px;
}

.field-label {
  padding-top: 9px;
  text-align: right;
  color: var(--color-text-regular);
}

.required {
  margin-right: 3px;
  color: var(--color-danger);
}

.field-control {
  min-height: 62px;
}

.textarea {
  height: auto;
  padding: 10px 12px;
  resize: vertical;
}

.error-text {
  margin-top: 3px;
  font-size: 12px;
  line-height: 18px;
  color: var(--color-danger);
}

.err-enter-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.err-enter-from {
  opacity: 0;
  transform: translateY(-3px);
}

.form-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 20px;
  border-top: 1px solid var(--color-border);
}

.form-footer .btn-lg {
  min-width: 180px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ---------- 订单摘要 ---------- */
.summary-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 4px;
}

.summary-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.summary-thumb {
  flex-shrink: 0;
  width: 52px;
  height: 52px;
  border-radius: var(--radius-md);
}

.summary-thumb :deep(img) {
  padding: 4px;
}

.summary-info {
  flex: 1;
  min-width: 0;
}

.summary-title {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.summary-meta {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.summary-line {
  font-variant-numeric: tabular-nums;
}

.amounts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  margin: 20px 0 0;
  padding-top: 18px;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-secondary);
}

.amounts dd {
  margin: 0;
  text-align: right;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.pay-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px dashed var(--color-border);
  font-size: 16px;
}

.tip {
  margin-top: 12px;
  font-size: 12px;
  color: var(--color-text-placeholder);
  text-align: right;
}

/* ---------- 成功页 ---------- */
.success {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 720px;
  margin: 0 auto;
  padding: 44px 40px 40px;
  text-align: center;
}

.success-icon {
  color: var(--color-success);
  animation: pop 0.5s var(--ease-out);
}

@keyframes pop {
  0% {
    transform: scale(0.4);
    opacity: 0;
  }
  70% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.success-title {
  margin-top: 12px;
  font-size: 26px;
  font-weight: 500;
}

.order-no {
  margin-top: 8px;
  font-size: 16px;
  color: var(--color-text-secondary);
}

.order-no strong {
  color: var(--color-text);
  font-family: Consolas, var(--font-number), monospace;
  letter-spacing: 0.5px;
}

.order-info {
  display: grid;
  grid-template-columns: 90px 1fr;
  gap: 10px 16px;
  width: 100%;
  max-width: 480px;
  margin: 26px 0 0;
  padding: 20px 24px;
  text-align: left;
  border-radius: var(--radius-lg);
  background: var(--color-bg);
}

.order-info dt {
  color: var(--color-text-secondary);
}

.order-info dd {
  margin: 0;
}

.gap {
  display: inline-block;
  width: 1.5em;
}

.mock-note {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  max-width: 520px;
  margin-top: 18px;
  font-size: 13px;
  text-align: left;
  color: var(--color-text-secondary);
}

.mock-note .app-icon {
  margin-top: 3px;
  color: var(--color-warning);
}

code {
  padding: 0 4px;
  border-radius: 4px;
  background: var(--color-input-bg);
  font-family: Consolas, monospace;
  font-size: 12px;
}

.success-actions {
  display: flex;
  gap: 12px;
  margin-top: 28px;
}

@media (max-width: 1000px) {
  .checkout-grid {
    grid-template-columns: 1fr;
  }

  .summary-card {
    position: static;
  }
}

@media (max-width: 560px) {
  .field {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .field-label {
    text-align: left;
    padding-top: 0;
  }

  .line {
    width: 24px;
  }
}
</style>
