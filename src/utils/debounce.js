/**
 * 防抖：连续触发时只在最后一次触发后 wait 毫秒执行一次。
 * 用在搜索联想上：用户每敲一个字母都发请求太浪费，停顿 300ms 再请求。
 */
export function debounce(fn, wait = 300) {
  let timer = null
  function debounced(...args) {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      fn.apply(this, args)
    }, wait)
  }
  // 组件卸载时取消尚未执行的调用，防止访问已销毁的组件
  debounced.cancel = () => {
    clearTimeout(timer)
    timer = null
  }
  return debounced
}
