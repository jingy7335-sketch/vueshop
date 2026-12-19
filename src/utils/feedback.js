/**
 * 统一的消息提示 / 确认框封装
 * 页面里只调用 toast.success() / confirmDialog()，不直接依赖 Element Plus，
 * 以后想换成别的 UI 库，只需要改这一个文件。
 */
import { h } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/message-box/style/css'

/**
 * 提示出现的位置：紧贴顶栏下方（顶栏底部 + 4px，桌面端约 84px）
 * 每次弹出时现量顶栏高度：窄屏下顶栏会换行变高，固定的数字会盖住顶栏或离得太远
 */
function topOffset() {
  const header = typeof document !== 'undefined' ? document.querySelector('.app-header') : null
  const bottom = header ? header.getBoundingClientRect().bottom : 80
  return Math.round(Math.max(bottom, 0)) + 4
}

const base = () => ({ offset: topOffset(), grouping: true, duration: 2000 })

export const toast = {
  success: (message) => ElMessage({ ...base(), type: 'success', message }),
  warning: (message) => ElMessage({ ...base(), type: 'warning', message }),
  error: (message) => ElMessage({ ...base(), type: 'error', message, duration: 3000 }),
  info: (message) => ElMessage({ ...base(), type: 'info', message }),

  /**
   * 带"撤销"按钮的提示：duration 毫秒内点"撤销"会执行 onUndo
   * 用 Vue 的 h() 函数把文字和按钮组合成提示内容；grouping: false 保证连续删除多件时每条提示各自独立
   */
  undoable(message, onUndo, duration = 5000) {
    let handler = null
    const content = h('span', { class: 'undo-toast' }, [
      h('span', message),
      h(
        'button',
        {
          type: 'button',
          class: 'undo-toast-btn',
          'data-testid': 'undo-delete',
          onClick: () => {
            handler?.close()
            onUndo()
          },
        },
        '撤销',
      ),
    ])
    handler = ElMessage({ ...base(), grouping: false, type: 'success', message: content, duration })
    return handler
  },
}

/**
 * 二次确认框，用户点"确定"返回 true，点"取消"或关闭返回 false
 */
export async function confirmDialog(message, title = '提示', options = {}) {
  try {
    await ElMessageBox.confirm(message, title, {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      autofocus: false,
      ...options,
    })
    return true
  } catch {
    return false
  }
}
