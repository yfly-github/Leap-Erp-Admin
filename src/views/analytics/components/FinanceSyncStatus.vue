<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Clock3, RefreshCw, AlertCircle } from 'lucide-vue-next'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'
import { isZeroAmount } from '../../../utils/reconciliation'
import type { SyncJob } from '../../../types/wb'
import type { AccountSnapshot } from '../../../types/account'

const props = defineProps<{ jobs: SyncJob[]; accounts: AccountSnapshot[] }>()
const rows = computed(() =>
  props.jobs.map((job) => {
    const account = props.accounts.find((row) => row.store_id === job.store_id)
    const result = job.verification
    const active = job.status === 'queued' || job.status === 'running'
    const stale = result && account?.fetched_at && result.balance_at !== account.fetched_at
    let title = '上次仅同步了报表，点击“同步财务”完成余额核对'
    let description = ''
    let tone = 'pending'
    if (active) {
      const phases: Record<string, string> = {
        details: '正在获取财务明细',
        reports: '正在获取报表汇总',
        verify: '正在核对报表与刷新余额',
      }
      title =
        job.status === 'queued' ? '财务核对已排队' : phases[job.phase || 'details'] || '财务核对中'
      description = `已读取 ${job.processed} 条明细；完成后统一更新核对结果`
    } else if (job.status === 'failed') {
      title = '财务同步未完成'
      description = job.error || '请查看同步记录并重试'
      tone = 'error'
    } else if (stale) {
      title = '余额已更新，待手动同步财务复核'
      description = '上次核对结果对应旧余额快照'
    } else if (result) {
      const labels = {
        matched: '本次账面已对平',
        evidence_pending: '差额待官方凭证',
        reports_incomplete: '报表明细待补全',
        balance_pending: '余额待刷新',
      }
      title = labels[result.state]
      tone = result.state === 'matched' ? 'matched' : 'pending'
      const amounts = result.groups
        .flatMap((row) =>
          row.difference !== null && !isZeroAmount(row.difference)
            ? [formatDecimalAmount(row.difference, row.currency)]
            : [],
        )
        .join(' · ')
      description =
        result.state === 'evidence_pending'
          ? `${amounts} · 已获取本次最新可用报表，未将差额计入订单或费用`
          : result.message
      if (result.state === 'balance_pending' && result.next_balance_request_at)
        description += ` 下次允许刷新：${formatDate(result.next_balance_request_at)}`
    }
    return { job, account, result, active, title, description, tone }
  }),
)
</script>

<template>
  <div
    v-if="rows.length"
    class="finance-sync-status"
    aria-live="polite"
  >
    <article
      v-for="row in rows"
      :key="row.job.store_id"
      :class="['finance-sync-result', row.tone]"
    >
      <div class="finance-sync-result-line">
        <RefreshCw
          v-if="row.active"
          :size="14"
          class="spin"
        />
        <CheckCircle2
          v-else-if="row.tone === 'matched'"
          :size="14"
        />
        <AlertCircle
          v-else-if="row.tone === 'error'"
          :size="14"
        />
        <Clock3
          v-else
          :size="14"
        />
        <span v-if="rows.length > 1">
          {{ row.account?.store_name || `店铺 ${row.job.store_id}` }} ·
        </span>
        <strong>{{ row.title }}</strong>
        <span>{{ row.description }}</span>
      </div>
      <small
        v-if="row.result && !row.active"
        class="finance-sync-times"
      >
        报表截至 {{ row.result.report_date_to || '暂无' }}
        <span>余额更新 {{ formatDate(row.result.balance_at) }}</span>
        <span>核对于 {{ formatDate(row.result.checked_at) }}</span>
        <span v-if="row.job.source_comparison">
          原始记录变更 {{ row.job.source_comparison.changed_records }} 条 · 撤销
          {{ row.job.source_comparison.retired_records }} 条
        </span>
      </small>
    </article>
  </div>
</template>

<style scoped>
.finance-sync-status {
  margin-top: 16px;
  border-top: 1px solid #edf1f7;
  padding-top: 12px;
}
.finance-sync-result + .finance-sync-result {
  margin-top: 10px;
}
.finance-sync-result-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  color: #8b6a36;
  font-size: 12px;
  line-height: 1.7;
}
.finance-sync-result-line strong {
  font-weight: 600;
}
.matched .finance-sync-result-line {
  color: #238b76;
}
.error .finance-sync-result-line {
  color: #d75148;
}
.finance-sync-times {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 5px;
  color: #8b9bb4;
  font-size: 11px;
  line-height: 1.7;
}
</style>
