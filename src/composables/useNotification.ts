import { readonly, ref } from 'vue'

const message = ref('')
let timeout: ReturnType<typeof setTimeout> | undefined

export function useNotification() {
  function dismiss() {
    clearTimeout(timeout)
    message.value = ''
  }

  function notify(value: string) {
    dismiss()
    message.value = value
    timeout = setTimeout(dismiss, 5000)
  }

  return { message: readonly(message), notify, dismiss }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试'
}
