<script setup lang="ts">
import type { PriceSnapshot } from '../../../types/wb'
import PriceValue from './PriceValue.vue'

defineProps<{ listing?: PriceSnapshot | null }>()
</script>

<template>
  <div class="order-current-prices">
    <div>
      <span>零售</span>
      <PriceValue
        :value="listing?.retail_price"
        :currency="listing?.currency"
      />
    </div>
    <div>
      <span>折后</span>
      <PriceValue
        :value="listing?.seller_price"
        :currency="listing?.currency"
      />
    </div>
    <small class="cell-sub">
      商家折扣 {{ listing?.seller_discount != null ? listing.seller_discount + '%' : '—' }}
    </small>
  </div>
</template>
