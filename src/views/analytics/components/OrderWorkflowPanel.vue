<script setup lang="ts">
import { ArrowUpRight, ListChecks } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { OrderWorkflowKey, OrderWorkflowSummary } from '../../../types/orderWorkflow'
defineProps<{ data: OrderWorkflowSummary; loading?: boolean; allTime?: boolean }>()
defineEmits<{ inspect: [key: OrderWorkflowKey]; all: [] }>()
</script>
<template>
  <section
    class="panel workflow-panel"
    aria-label="WB订单状态分组对照"
  >
    <header>
      <h2>
        <ListChecks :size="17" />
        状态分组对照
        <HelpTooltip :text="data.note" />
      </h2>
      <div>
        <span>{{ allTime ? '全部时间' : '当前筛选' }} · {{ data.total }} 笔</span>
        <button
          v-if="!allTime"
          class="btn"
          :disabled="loading"
          @click="$emit('all')"
        >
          按全部时间核对
        </button>
      </div>
    </header>
    <div class="workflow-groups">
      <button
        v-for="group in data.groups"
        :key="group.key"
        type="button"
        :disabled="loading || !group.count"
        :aria-label="group.label + '，查看' + group.count + '笔订单'"
        @click="$emit('inspect', group.key)"
      >
        <span>{{ group.label }}</span>
        <strong>
          {{ loading ? '—' : group.count }}
          <small>笔</small>
        </strong>
        <ArrowUpRight :size="14" />
      </button>
    </div>
    <p>
      按 API 状态推导 · 完成页对照包含签收、分拣、待自提及取消等状态，点击数字查看拆分和订单清单。
    </p>
  </section>
</template>
<style scoped>
.workflow-panel {
  padding: 12px 22px 14px;
}
header,
header h2,
header > div {
  display: flex;
  align-items: center;
  gap: 9px;
}
header {
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 9px;
}
header h2 {
  margin: 0;
  color: #344d6d;
  font-size: 13px;
  font-weight: 600;
}
header > div > span {
  color: #8b9ab0;
  font-size: 11px;
}
header .btn {
  padding: 6px 10px;
  font-size: 11px;
}
.workflow-groups {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}
.workflow-groups button {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 4px 7px;
  padding: 7px 12px;
  text-align: left;
  border: 1px solid #e8edf6;
  border-radius: 7px;
  background: #fbfcfe;
  color: #7a8da8;
  cursor: pointer;
  transition:
    border-color 150ms,
    background 150ms;
}
.workflow-groups button > span {
  grid-column: 1 / -1;
  font-size: 11px;
}
.workflow-groups strong {
  color: #456186;
  font-size: 17px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.workflow-groups small {
  margin-left: 6px;
  color: #9aa8bb;
  font-size: 10px;
  font-weight: 400;
}
.workflow-groups button:not(:disabled):hover {
  border-color: #bdcbf4;
  background: #f5f8ff;
}
.workflow-groups button:focus-visible {
  outline: 2px solid #aebfff;
  outline-offset: 2px;
}
.workflow-groups button:disabled {
  opacity: 0.55;
  cursor: default;
}
.workflow-panel p {
  margin: 8px 0 0;
  color: #95a2b6;
  font-size: 10px;
  line-height: 1.5;
}
@media (max-width: 900px) {
  .workflow-groups {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 520px) {
  .workflow-panel {
    padding: 16px;
  }
  .workflow-groups {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
