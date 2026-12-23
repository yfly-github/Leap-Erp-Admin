<script setup lang="ts">
import type { ProductPricing } from '../../../types/wb'
import { formatDecimalAmount } from '../../../utils/finance'

const props = defineProps<{ pricing?: ProductPricing | null }>()

function range(kind: 'retail' | 'seller') {
  const pricing = props.pricing
  if (!pricing) return '未获取'
  const minimum = kind === 'retail' ? pricing.retail_min : pricing.seller_min
  const maximum = kind === 'retail' ? pricing.retail_max : pricing.seller_max
  if (minimum == null) return '未获取'
  return maximum != null && minimum !== maximum
    ? `${formatDecimalAmount(minimum, pricing.currency)} — ${formatDecimalAmount(maximum, pricing.currency)}`
    : formatDecimalAmount(minimum, pricing.currency)
}
</script>

<template>
  <div class="product-price-cell">
    <small
      class="cell-sub"
      title="WB 价格接口 discountedPrice，已含商家折扣，未包含 SPP 与个性化优惠"
    >
      WB 售价（商家折后）
    </small>
    <strong>{{ range('seller') }}</strong>
    <small class="cell-sub">零售价 {{ range('retail') }}</small>
    <small
      v-if="pricing?.discount != null"
      class="cell-sub"
    >
      商家折扣 {{ pricing.discount }}%
    </small>
  </div>
</template>
