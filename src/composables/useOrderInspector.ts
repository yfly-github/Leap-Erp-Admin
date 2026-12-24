import { shallowRef } from 'vue'
import type { Order } from '../types/wb'
import type { OrderDetailSection } from '../types/orderDetail'

/** Keep the selected order while moving between its detail sections. */
export function useOrderInspector() {
  const current = shallowRef<{ order: Order; section: OrderDetailSection } | null>(null)

  function open(order: Order, section: OrderDetailSection = 'overview') {
    current.value = { order, section }
  }

  function navigate(section: OrderDetailSection) {
    if (current.value) current.value = { ...current.value, section }
  }

  function close() {
    current.value = null
  }

  return { current, open, navigate, close }
}
