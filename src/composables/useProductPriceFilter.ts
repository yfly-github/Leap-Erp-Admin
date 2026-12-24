import { ref } from 'vue'
import type { PageQuery } from '../types/wb'
import { useNotification } from './useNotification'

export function useProductPriceFilter() {
  const minimum = ref('')
  const maximum = ref('')
  const currency = ref('CNY')
  const basis = ref<'seller' | 'retail' | 'club'>('seller')
  const ratingMinimum = ref('')
  const ratingMaximum = ref('')
  const ratingStatus = ref<'all' | 'rated' | 'unrated'>('all')
  const query = ref<Partial<PageQuery>>({})
  const { notify } = useNotification()

  function apply() {
    if ((minimum.value || maximum.value) && !currency.value) {
      notify('请先选择价格币种')
      return
    }
    const min = minimum.value === '' ? undefined : Number(minimum.value)
    const max = maximum.value === '' ? undefined : Number(maximum.value)
    if (
      (min != null && (!Number.isFinite(min) || min < 0)) ||
      (max != null && (!Number.isFinite(max) || max < 0))
    ) {
      notify('价格请输入有效的非负金额')
      return
    }
    if (min != null && max != null && min > max) {
      notify('最低价格不能高于最高价格')
      return
    }
    const scoreMin = ratingMinimum.value === '' ? undefined : Number(ratingMinimum.value)
    const scoreMax = ratingMaximum.value === '' ? undefined : Number(ratingMaximum.value)
    if (
      [scoreMin, scoreMax].some(
        (value) => value != null && (!Number.isFinite(value) || value < 0 || value > 5),
      )
    ) {
      notify('评分请输入 0 至 5 之间的数值')
      return
    }
    if (scoreMin != null && scoreMax != null && scoreMin > scoreMax) {
      notify('最低评分不能高于最高评分')
      return
    }
    query.value = {
      rating_min: scoreMin,
      rating_max: scoreMax,
      rating_status: ratingStatus.value === 'all' ? '' : ratingStatus.value,
      price_min: min,
      price_max: max,
      currency: currency.value,
      price_basis: basis.value,
    }
  }

  function reset() {
    minimum.value = ''
    maximum.value = ''
    currency.value = 'CNY'
    basis.value = 'seller'
    ratingMinimum.value = ''
    ratingMaximum.value = ''
    ratingStatus.value = 'all'
    query.value = {}
  }

  return {
    minimum,
    maximum,
    currency,
    basis,
    ratingMinimum,
    ratingMaximum,
    ratingStatus,
    query,
    apply,
    reset,
  }
}
