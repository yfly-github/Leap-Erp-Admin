<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, CircleAlert, CircleCheck, ReceiptText } from 'lucide-vue-next'
import type { OrderReferenceAmount } from '../../../types/orderAmounts'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import { formatReferenceAmount, referenceStatusRows } from '../../../utils/orderAmounts'

const props = withDefaults(
  defineProps<{
    amounts: OrderReferenceAmount[]
    convertedAmounts?: OrderReferenceAmount[]
    loading?: boolean
  }>(),
  { convertedAmounts: () => [], loading: false },
)
const basis = ref<'seller' | 'original'>('seller')
const rows = computed(() => (basis.value === 'seller' ? props.convertedAmounts : props.amounts))
const help = computed(
  () =>
    '按当前筛选范围内每笔订单的 WB 参考价格相加，包含未签收、取消和退回订单，不代表结算收入或账户余额。签收项按订单当前状态统计，也不是签收后的结算回款。' +
    (basis.value === 'seller'
      ? '店铺币种使用 WB 返回的折算价格 convertedPrice，每笔除以 100，不使用当前汇率重新换算。'
      : '销售原币使用 WB 返回的 price，每笔除以 100。') +
    '不同币种分别列示；缺少价格的订单不按零元计入，部分缺失时只显示已知合计。',
)
</script>

<template>
  <section
    class="panel order-amount-strip"
    :aria-busy="loading"
  >
    <div class="order-amount-heading">
      <div class="order-amount-title">
        <span
          class="order-amount-icon"
          aria-hidden="true"
        >
          <ReceiptText :size="17" />
        </span>
        <h2>
          下单参考金额
          <HelpTooltip :text="help" />
        </h2>
      </div>
      <div class="order-amount-basis">
        <select
          v-model="basis"
          aria-label="下单参考金额币种口径"
          title="店铺币种使用 WB 返回的折算参考价；销售原币保留订单原始币种"
        >
          <option value="seller">店铺币种 · WB 折算</option>
          <option value="original">销售原币</option>
        </select>
        <ChevronDown
          :size="13"
          aria-hidden="true"
        />
      </div>
    </div>
    <span
      v-if="loading"
      class="muted"
      role="status"
    >
      正在更新金额…
    </span>
    <div
      v-else-if="rows.length"
      class="order-amount-groups"
    >
      <div
        v-for="row in rows"
        :key="row.currency_code ?? 'unknown'"
        class="order-amount-row"
      >
        <template v-if="row.currency_code != null">
          <div class="order-amount-total">
            <span>{{ row.priced_count < row.count ? '已知合计' : '合计' }}</span>
            <strong>{{ formatReferenceAmount(row.amount_minor, row.currency_code) }}</strong>
          </div>
          <span
            v-for="item in referenceStatusRows(row)"
            :key="item.key"
            :data-status="item.key"
            class="order-amount-status"
          >
            <span
              class="order-amount-status-dot"
              aria-hidden="true"
            ></span>
            <span>
              {{ item.label }}
              <em>{{ item.count }} 笔</em>
            </span>
            <b>{{ formatReferenceAmount(item.amount, row.currency_code) }}</b>
          </span>
          <small
            class="order-amount-coverage"
            :class="{ 'is-incomplete': row.priced_count < row.count }"
          >
            <component
              :is="row.priced_count < row.count ? CircleAlert : CircleCheck"
              :size="13"
              aria-hidden="true"
            />
            {{ row.priced_count }} / {{ row.count }} 笔有价格
            <template v-if="row.priced_count < row.count">
              · {{ row.count - row.priced_count }} 笔缺少价格
            </template>
          </small>
        </template>
        <span
          v-else
          class="order-amount-coverage"
        >
          <CircleAlert
            :size="13"
            aria-hidden="true"
          />
          {{ row.count }} 笔缺少币种，未计入金额
        </span>
      </div>
    </div>
    <span
      v-else
      class="muted"
    >
      {{
        basis === 'seller' && amounts.length
          ? '尚未获取店铺币种金额，可切换销售原币查看'
          : '暂无订单参考金额'
      }}
    </span>
  </section>
</template>

<style scoped>
.order-amount-strip {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px 24px;
  padding: 18px 22px;
}
.order-amount-heading,
.order-amount-title {
  display: flex;
  align-items: center;
}
.order-amount-heading {
  flex-wrap: wrap;
  gap: 12px 18px;
}
.order-amount-title {
  gap: 9px;
}
.order-amount-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: #7488aa;
  background: #f2f5fb;
  border-radius: 9px;
}
h2 {
  display: flex;
  align-items: center;
  gap: 2px;
  margin: 0;
  color: #536987;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.order-amount-basis {
  position: relative;
  display: flex;
  align-items: center;
}
.order-amount-basis select {
  appearance: none;
  width: 164px;
  height: 34px;
  padding: 0 30px 0 12px;
  line-height: normal;
  font-size: 12px;
  color: #627899;
  background: #f9fbff;
  border: 1px solid #e1e8f3;
  border-radius: 7px;
  transition:
    border-color 150ms,
    background 150ms;
}
.order-amount-basis select:hover {
  background: #f2f6ff;
  border-color: #bfcbeb;
}
.order-amount-basis > svg {
  position: absolute;
  right: 11px;
  color: #8c9cba;
  pointer-events: none;
}
.order-amount-groups {
  display: grid;
  flex: 1 1 650px;
  min-width: 0;
  gap: 12px;
}
.order-amount-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 12px;
  font-variant-numeric: tabular-nums;
}
.order-amount-total {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding-right: 20px;
  margin-right: 6px;
  border-right: 1px solid #e7ecf5;
  white-space: nowrap;
}
.order-amount-total > span {
  color: #8998ae;
  font-size: 11px;
}
.order-amount-total strong {
  color: #3c5d92;
  font-size: 19px;
  font-weight: 650;
  letter-spacing: -0.3px;
}
.order-amount-status {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  padding: 6px 10px;
  color: #687e9d;
  background: #f5f7fb;
  border: 1px solid #edf1f7;
  border-radius: 6px;
  font-size: 11px;
}
.order-amount-status-dot {
  width: 5px;
  height: 5px;
  background: currentColor;
  border-radius: 50%;
}
.order-amount-status em {
  margin-left: 3px;
  font-size: 10px;
  font-style: normal;
  opacity: 0.8;
}
.order-amount-status b {
  font-weight: 600;
  white-space: nowrap;
}
.order-amount-status[data-status='sold'] {
  color: #39816f;
  background: #f1f9f6;
  border-color: #e5f1ec;
}
.order-amount-status[data-status='pending'] {
  color: #a37838;
  background: #fdf8ee;
  border-color: #f5eddc;
}
.order-amount-status[data-status='returned'] {
  color: #9476b1;
  background: #f8f3fc;
  border-color: #eee5f5;
}
.order-amount-coverage {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  color: #8a9ab1;
  font-size: 11px;
}
.order-amount-coverage > svg {
  flex-shrink: 0;
}
.order-amount-coverage.is-incomplete {
  color: #a37838;
}
@media (max-width: 760px) {
  .order-amount-strip {
    gap: 14px;
    padding: 16px;
  }
  .order-amount-heading {
    flex: 1;
    justify-content: space-between;
  }
  .order-amount-basis select {
    width: 158px;
  }
  .order-amount-total {
    flex-basis: 100%;
    padding: 0;
    margin: 0 0 2px;
    border: 0;
  }
  .order-amount-coverage {
    flex-basis: 100%;
    margin: 0;
  }
}
</style>
