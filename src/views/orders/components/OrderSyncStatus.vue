<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, Clock3 } from 'lucide-vue-next'
import { useOrderSyncSummary } from '../../../composables/useOrderSyncSummary'
import { formatDate } from '../../../utils/format'
import { jobLabels } from '../../../utils/labels'

import { useWorkspaceStore } from '../../../stores/workspace'
import { errorMessage, useNotification } from '../../../composables/useNotification'

const { summaries, error, load } = useOrderSyncSummary()
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const financeBusy = ref(false)

async function synchronizeFinance() {
  financeBusy.value = true
  try {
    notify(await workspace.synchronize('finance', 'full'))
    await load()
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    financeBusy.value = false
  }
}
const resources = [
  { key: 'orders', label: '订单' },
  { key: 'finance', label: '财务' },
] as const
const overview = computed(() => {
  if (!summaries.value.length) return '正在读取同步情况…'
  if (summaries.value.length === 1) {
    const row = summaries.value[0]
    return resources
      .map(({ key, label }) => {
        const checkpoint = row[key]
        if (checkpoint.latest && checkpoint.latest.status !== 'success')
          return (
            label +
            jobLabels[checkpoint.latest.status] +
            (checkpoint.latest.phase === 'refresh' ? '（复查全部历史订单）' : '')
          )
        return (
          label +
          '最近完成 ' +
          (checkpoint.last_success?.finished_at
            ? formatDate(checkpoint.last_success.finished_at)
            : '暂无')
        )
      })
      .join(' · ')
  }
  return resources
    .map(
      ({ key, label }) =>
        label +
        '已有成功记录 ' +
        summaries.value.filter((row) => row[key].last_success).length +
        '/' +
        summaries.value.length +
        ' 家店铺',
    )
    .join(' · ')
})
const attention = computed(() =>
  summaries.value.some((row) =>
    resources.some(({ key }) => row[key].latest?.status === 'failed' || row[key].latest?.error),
  ),
)
</script>

<template>
  <div class="order-sync-status">
    <div
      v-if="error"
      class="order-sync-error"
      role="status"
    >
      同步情况读取失败
      <button
        class="text-button"
        type="button"
        @click="load"
      >
        重新读取
      </button>
    </div>
    <details v-else>
      <summary :class="{ attention }">
        <Clock3 :size="13" />
        <span>{{ overview }}</span>
        <span class="order-sync-expand">
          同步情况
          <ChevronDown :size="12" />
        </span>
      </summary>
      <div class="order-sync-details">
        <p>
          手动同步订单会复查全部已保存订单的状态、销售和退货，并继续同步财务费用及余额。两阶段均完成后再下载核对；官方未出账的部分保留待出账标记。
        </p>
        <div
          v-for="row in summaries"
          :key="row.store_id"
          class="order-sync-shop"
        >
          <strong>{{ row.store_name }}</strong>
          <div
            v-for="resource in resources"
            :key="resource.key"
            class="order-sync-resource"
          >
            <b>{{ resource.label }}</b>
            <div>
              <span>最近成功 {{ formatDate(row[resource.key].last_success?.finished_at) }}</span>
              <span
                v-if="
                  row[resource.key].last_success?.range_from &&
                  row[resource.key].last_success?.range_to
                "
              >
                覆盖 {{ formatDate(row[resource.key].last_success!.range_from).split(' ')[0] }} —
                {{ formatDate(row[resource.key].last_success!.range_to).split(' ')[0] }}
              </span>
              <small v-else>暂无可确认的成功覆盖范围</small>
            </div>
            <span
              v-if="row[resource.key].latest"
              class="order-sync-latest"
            >
              最近任务 #{{ row[resource.key].latest!.id }} ·
              {{ jobLabels[row[resource.key].latest!.status] }}
              <small
                v-if="resource.key === 'orders' && row.orders.latest?.refreshed_orders != null"
              >
                已复查 {{ row.orders.latest.refreshed_orders }} 单 · 新单范围读取
                {{ row.orders.latest.listed_records || 0 }} 条
              </small>
              <small v-else>{{ row[resource.key].latest!.processed }} 次记录处理</small>
            </span>
            <span
              v-else
              class="muted"
            >
              尚未同步
            </span>
            <p
              v-if="row[resource.key].latest?.error"
              class="order-sync-warning"
            >
              {{ row[resource.key].latest!.error }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="btn"
          :disabled="financeBusy"
          @click="synchronizeFinance"
        >
          {{ financeBusy ? '正在提交…' : '同步财务明细' }}
        </button>
        <RouterLink
          class="text-button"
          to="/sync"
        >
          查看全部同步记录
        </RouterLink>
      </div>
    </details>
  </div>
</template>
