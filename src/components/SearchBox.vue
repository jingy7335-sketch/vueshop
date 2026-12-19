<script setup>
/**
 * 顶栏搜索框
 * - 回车或点击放大镜按钮 → 跳转到 /search?q=关键词（关键词为空时提示）
 * - 输入时 300ms 防抖请求"搜索联想"，下拉显示前 6 条匹配商品，支持 ↑ ↓ 回车 Esc 键盘操作
 * - 快速输入时用 AbortController 取消上一次还没返回的联想请求
 * - 输入框为空并获得焦点时，下拉显示"搜索历史"和"热门搜索"
 */
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { searchProducts } from '@/api/product'
import { debounce } from '@/utils/debounce'
import { toast } from '@/utils/feedback'
import { getCategoryName } from '@/utils/categoryMap'
import { formatPrice } from '@/utils/format'
import { HOT_KEYWORDS } from '@/utils/constants'
import { useHistoryStore } from '@/stores/history'
import AppIcon from './AppIcon.vue'
import ProductImage from './ProductImage.vue'

const route = useRoute()
const router = useRouter()

const inputRef = ref(null)
const keyword = ref('')
const focused = ref(false)
const open = ref(false)
const suggestions = ref([])
const suggestTotal = ref(0)
const suggestLoading = ref(false)
const activeIndex = ref(-1)
const history = useHistoryStore()

/** 输入框为空且获得焦点时，显示搜索历史 / 热门搜索 */
const showHistory = computed(() => focused.value && !keyword.value.trim())
let controller = null

// 在搜索结果页时，输入框显示当前搜索的关键词；离开搜索页后清空输入框
watch(
  () => [route.path, route.query.q],
  ([path, q]) => {
    if (path === '/search') keyword.value = typeof q === 'string' ? q : ''
    else if (!focused.value) keyword.value = ''
  },
  { immediate: true },
)

// 页面切换（包括浏览器前进 / 后退，此时输入框可能仍有焦点）时收起下拉框
watch(
  () => route.fullPath,
  () => {
    open.value = false
    activeIndex.value = -1
  },
)

/** 防抖后的联想请求：用户停止输入 300ms 后才真正发请求 */
const fetchSuggestions = debounce(async (q) => {
  controller?.abort()
  controller = new AbortController()
  suggestLoading.value = true
  try {
    const res = await searchProducts(q, {
      limit: 6,
      select: 'title,thumbnail,price,category',
      signal: controller.signal,
    })
    if (keyword.value.trim() !== q) return // 返回时关键词已经变了，丢弃
    suggestions.value = res.products || []
    suggestTotal.value = res.total || 0
    open.value = focused.value
  } catch {
    // 被取消或请求失败：联想只是辅助功能，静默处理即可
  } finally {
    suggestLoading.value = false
  }
}, 300)

watch(keyword, (value) => {
  const q = value.trim()
  activeIndex.value = -1
  if (!q) {
    fetchSuggestions.cancel()
    controller?.abort()
    suggestions.value = []
    open.value = false
    return
  }
  // 只有用户正在输入时才请求联想（路由同步关键词时不请求）
  if (focused.value) fetchSuggestions(q)
})

function onFocus() {
  focused.value = true
  if (suggestions.value.length && keyword.value.trim()) open.value = true
}

function onBlur() {
  focused.value = false
  open.value = false
}

function close() {
  open.value = false
  activeIndex.value = -1
}

/** 提交搜索 */
function submit() {
  // 键盘选中了某条联想 → 直接进入商品详情
  if (open.value && activeIndex.value >= 0 && suggestions.value[activeIndex.value]) {
    goDetail(suggestions.value[activeIndex.value])
    return
  }
  const q = keyword.value.trim()
  if (!q) {
    toast.warning('请输入要搜索的商品名称')
    inputRef.value?.focus()
    return
  }
  fetchSuggestions.cancel()
  controller?.abort()
  close()
  inputRef.value?.blur()
  router.push({ path: '/search', query: { q } })
}

/** 点击历史词 / 热门词：直接搜索 */
function searchWord(word) {
  inputRef.value?.blur()
  router.push({ path: '/search', query: { q: word } })
}

function goDetail(item) {
  close()
  inputRef.value?.blur()
  router.push(`/product/${item.id}`)
}

/** ↑ ↓ 在联想列表中移动高亮，Esc 关闭 */
function onKeydown(e) {
  // 中文输入法正在组字（拼音还没上屏）时，↑ ↓ 回车是给输入法选候选词用的，不能拦截
  if (e.isComposing || e.keyCode === 229) return
  if (!open.value || !suggestions.value.length) return
  const len = suggestions.value.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % len
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + len) % len
  } else if (e.key === 'Escape') {
    close()
  }
}

/** 把标题按关键词切分，命中的部分高亮显示（不使用 v-html，避免 XSS） */
function highlight(text, q) {
  const kw = q.trim().toLowerCase()
  if (!kw) return [{ text, hit: false }]
  const parts = []
  const lower = text.toLowerCase()
  let start = 0
  let idx = lower.indexOf(kw)
  while (idx !== -1) {
    if (idx > start) parts.push({ text: text.slice(start, idx), hit: false })
    parts.push({ text: text.slice(idx, idx + kw.length), hit: true })
    start = idx + kw.length
    idx = lower.indexOf(kw, start)
  }
  if (start < text.length) parts.push({ text: text.slice(start), hit: false })
  return parts
}

onBeforeUnmount(() => {
  fetchSuggestions.cancel()
  controller?.abort()
})
</script>

<template>
  <form class="search-box" :class="{ focused }" role="search" @submit.prevent="submit">
    <input
      ref="inputRef"
      v-model="keyword"
      class="search-input"
      type="search"
      placeholder="搜索商品名称..."
      autocomplete="off"
      aria-label="搜索商品"
      maxlength="50"
      @focus="onFocus"
      @blur="onBlur"
      @keydown="onKeydown"
    />
    <button type="submit" class="search-btn" aria-label="搜索">
      <AppIcon name="search" :size="18" />
    </button>

    <!-- 搜索联想下拉框；mousedown.prevent 防止点击时输入框先失焦导致下拉框关闭 -->
    <Transition name="dropdown">
      <div v-if="open" class="suggest-panel" @mousedown.prevent>
        <ul v-if="suggestions.length" class="suggest-list" role="listbox">
          <li
            v-for="(item, i) in suggestions"
            :key="item.id"
            role="option"
            class="suggest-item"
            :class="{ active: i === activeIndex }"
            :aria-selected="i === activeIndex"
            @mouseenter="activeIndex = i"
            @click="goDetail(item)"
          >
            <ProductImage
              class="suggest-thumb"
              :src="item.thumbnail"
              :alt="item.title"
              :icon-size="16"
            />
            <!--
              suggest-title 是上下两行的 flex 布局：第一行的文字和高亮片段必须包在同一个 span 里，
              否则每个 <mark> 都会变成单独的一行
            -->
            <span class="suggest-title">
              <span class="suggest-name">
                <template v-for="(part, j) in highlight(item.title, keyword)" :key="j">
                  <mark v-if="part.hit">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
              </span>
              <small>
                <!-- 第二行：英文原名（英文关键词在这里高亮）· 分类 -->
                <template v-for="(part, j) in highlight(item.titleEn || '', keyword)" :key="j">
                  <mark v-if="part.hit">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
                <template v-if="item.titleEn"> · </template>{{ getCategoryName(item.category) }}
              </small>
            </span>
            <span class="suggest-price">{{ formatPrice(item.price) }}</span>
          </li>
        </ul>
        <p v-else-if="!suggestLoading" class="suggest-empty">没有找到相关商品，换个词试试</p>
        <button v-if="suggestions.length" type="button" class="suggest-more" @click="submit">
          查看全部 {{ suggestTotal }} 条结果
          <AppIcon name="chevron-right" :size="14" />
        </button>
      </div>

      <!-- 搜索历史 + 热门搜索 -->
      <div v-else-if="showHistory" class="suggest-panel history-panel" @mousedown.prevent>
        <div v-if="history.keywords.length" class="history-block" data-testid="search-history">
          <div class="block-head">
            <span>搜索历史</span>
            <button type="button" class="block-action" @click="history.clearKeywords()">
              清空
            </button>
          </div>
          <div class="chips">
            <span v-for="word in history.keywords" :key="word" class="chip">
              <button type="button" class="chip-text" @click="searchWord(word)">{{ word }}</button>
              <button
                type="button"
                class="chip-del"
                :aria-label="`删除搜索记录 ${word}`"
                @click="history.removeKeyword(word)"
              >
                <AppIcon name="close" :size="12" />
              </button>
            </span>
          </div>
        </div>
        <div class="history-block">
          <div class="block-head"><span>热门搜索</span></div>
          <div class="chips">
            <button
              v-for="word in HOT_KEYWORDS"
              :key="word"
              type="button"
              class="chip chip-hot"
              @click="searchWord(word)"
            >
              {{ word }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </form>
</template>

<style scoped>
.search-box {
  position: relative;
  display: flex;
  align-items: center;
  width: 286px;
  height: 44px;
  border: 1px solid transparent;
  border-radius: var(--radius-lg);
  background: var(--color-input-bg);
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    box-shadow var(--transition-fast),
    width var(--transition);
}

.search-box.focused {
  width: 320px;
  border-color: var(--color-primary);
  background: #fff;
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
}

.search-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0 4px 0 16px;
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
}

.search-input::placeholder {
  color: var(--color-text-placeholder);
}

/* 去掉浏览器自带的清除按钮 */
.search-input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}

.search-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 100%;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  border-radius: 0 var(--radius-lg) var(--radius-lg) 0;
  transition: color var(--transition-fast);
}

.search-btn:hover,
.focused .search-btn {
  color: var(--color-primary);
}

.suggest-panel {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 200;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-pop);
}

.suggest-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: var(--radius-md);
  cursor: pointer;
}

.suggest-item.active {
  background: var(--color-primary-light);
}

.suggest-thumb {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
}

.suggest-thumb :deep(img) {
  padding: 3px;
}

.suggest-title {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
  font-size: 14px;
  line-height: 1.35;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.suggest-name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.suggest-title small {
  overflow: hidden;
  font-size: 12px;
  color: var(--color-text-secondary);
  text-overflow: ellipsis;
}

mark {
  color: var(--color-primary);
  background: none;
  font-weight: 600;
}

.suggest-price {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--color-price);
}

.suggest-empty {
  padding: 14px 10px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.suggest-more {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 100%;
  margin-top: 4px;
  padding: 8px;
  border: none;
  border-top: 1px solid var(--color-border);
  background: transparent;
  font-size: 13px;
  color: var(--color-primary);
}

.history-panel {
  padding: 12px 14px;
}

.history-block + .history-block {
  margin-top: 12px;
}

.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.block-action {
  border: none;
  background: none;
  font-size: 12px;
  color: var(--color-text-placeholder);
}

.block-action:hover {
  color: var(--color-primary);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  display: inline-flex;
  align-items: center;
  height: 28px;
  border: none;
  border-radius: var(--radius-pill);
  background: var(--color-input-bg);
  font-size: 13px;
  color: var(--color-text-regular);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.chip-hot {
  padding: 0 12px;
}

.chip-hot:hover,
.chip:has(.chip-text:hover) {
  color: var(--color-primary);
  background: var(--color-primary-light);
}

.chip-text {
  height: 100%;
  padding: 0 4px 0 12px;
  border: none;
  background: none;
  color: inherit;
}

.chip-del {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-right: 3px;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--color-text-placeholder);
}

.chip-del:hover {
  color: #fff;
  background: var(--color-text-placeholder);
}

.dropdown-enter-active,
.dropdown-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 900px) {
  .search-box,
  .search-box.focused {
    width: 100%;
  }
}
</style>
