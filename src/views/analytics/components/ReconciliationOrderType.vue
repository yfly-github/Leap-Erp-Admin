<script setup lang="ts">
import { computed } from 'vue'
import type { ReconciliationOrder } from '../../../types/reconciliation'
import { reconciliationOrderType } from '../../../utils/reconciliationOrderType'
const props = defineProps<{ order: ReconciliationOrder }>()
const type = computed(() => reconciliationOrderType(props.order))
</script>
<template>
  <span class="recon-order-types">
    <span
      :class="['recon-type-badge', type.tone]"
      :title="type.description"
      :aria-label="'订单类型：' + type.label"
    >
      {{ type.label }}
    </span>
    <span
      v-if="order.has_return_records"
      class="recon-type-badge returns"
      title="已发布财务报表中含退货或退款类记录；不代表已经确认实物退回入库。"
      aria-label="财务类型：含退货或退款记录"
    >
      含退货/退款记录
    </span>
  </span>
</template>
<style scoped>
.recon-order-types {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}
.recon-type-badge {
  display: inline-block;
  padding: 2px 5px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
}
.recon-type-badge.positive {
  color: #21866f;
  background: #edf7f2;
}
.recon-type-badge.neutral {
  color: #7b8ba2;
  background: #f1f4f8;
}
.recon-type-badge.seller {
  color: #be514b;
  background: #fdf0ee;
}
.recon-type-badge.warning {
  color: #ad783d;
  background: #fcf4e9;
}
.recon-type-badge.returns {
  color: #8670b3;
  background: #f5f0fb;
}
</style>
