<script setup lang="ts">
import { computed } from 'vue'
import { deductionImpact, formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'

const props = defineProps<{
  value: string | null | undefined
  currency: string
  deduction?: boolean
  muted?: boolean
}>()
const amount = computed(() =>
  props.deduction ? deductionImpact(props.value) : (props.value ?? null),
)
const tone = computed(() => (props.muted ? 'neutral' : settlementAmountTone(amount.value)))
</script>

<template>
  <span :class="['recon-money', tone]">
    {{ amount === null ? '待补全' : formatDecimalAmount(amount, currency) }}
  </span>
</template>
