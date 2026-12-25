<script setup lang="ts">
import { RefreshCw, Wallet } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'
import type { AccountSnapshot } from '../../../types/account'

defineProps<{ accounts: AccountSnapshot[]; loading: boolean; error: string }>()
defineEmits<{ refresh: [] }>()

function checkDescription(row: AccountSnapshot) {
  return `按财务报表记账日期 ${row.reports.date_from} 至 ${row.reports.date_to} 核对全店报表。
报表应付合计不跟随上方订单日期或状态筛选，包含未匹配到当前订单的交易和费用。
只有报表明细核对差额为零，才表示本次已同步报表核对一致；不代表开店以来全部报表均已同步。`
}
</script>

<template>
  <section class="panel account-panel">
    <div class="dashboard-panel-heading">
      <h2>
        <Wallet :size="17" />
        WB 账户资金
        <HelpTooltip
          text="直接读取 WB 账户余额接口，按店铺及币种分别展示，不受订单日期和状态筛选影响。账户余额与可提现金额是两个指标，以各自更新时间为准。"
        />
      </h2>
      <button
        class="icon-button"
        :disabled="loading"
        title="刷新 WB 账户余额"
        aria-label="刷新 WB 账户余额"
        @click="$emit('refresh')"
      >
        <RefreshCw
          :size="15"
          :class="{ spin: loading }"
        />
      </button>
    </div>
    <div class="account-list">
      <article
        v-for="row in accounts"
        :key="row.store_id"
        class="account-item"
      >
        <div class="account-item-heading">
          <span>{{ row.store_name }}</span>
          <small>账户余额</small>
        </div>
        <strong class="account-balance">
          {{ row.balance ? formatDecimalAmount(row.balance.current, row.balance.currency) : '—' }}
        </strong>
        <div class="account-withdrawable">
          <span>可提现</span>
          <b>
            {{
              row.balance
                ? formatDecimalAmount(row.balance.for_withdraw, row.balance.currency)
                : '尚未获取'
            }}
          </b>
          <HelpTooltip text="WB 返回的当前可提现金额，不代表已提现，也不代表历史提现总额。" />
        </div>
        <div class="account-updated">
          <span>
            {{
              row.fetched_at
                ? '更新于 ' + formatDate(row.fetched_at)
                : loading
                  ? '正在获取余额…'
                  : '尚未获取余额'
            }}
          </span>
          <HelpTooltip
            v-if="row.balance"
            text="中国区 CNY 余额接口返回单位为分，页面已换算为元；财务报表按原金额单位核算。刷新受到 WB 每店铺调用频率限制，限流时保留上次成功数据。"
          />
        </div>
        <p
          v-if="row.error"
          class="account-error"
          role="status"
        >
          {{ row.error }}
        </p>
        <p
          v-if="row.reports.date_to"
          class="account-updated"
        >
          财务报表截至 {{ row.reports.date_to }} · 与余额分别更新
        </p>
        <div
          v-for="check in row.reports.amounts"
          :key="check.currency"
          class="report-check"
        >
          <div>
            <span>已同步报表应付合计</span>
            <HelpTooltip :text="checkDescription(row)" />
            <b>{{ formatDecimalAmount(check.report_net, check.currency) }}</b>
            <HelpTooltip
              v-if="check.payout_total != null"
              :text="`本期全店商品结算回款：${formatDecimalAmount(check.payout_total, check.currency)}；物流：${check.logistics_total == null ? '未提供' : formatDecimalAmount(check.logistics_total, check.currency)}；罚款：${check.penalty_total == null ? '未提供' : formatDecimalAmount(check.penalty_total, check.currency)}。应付合计由 WB 报表直接提供，包含本期全部费用和调整，不限于当前已缓存订单。`"
            />
          </div>
          <div
            :class="[
              'report-check-state',
              {
                warning:
                  check.difference === null ||
                  check.mismatched_reports > 0 ||
                  Boolean(check.orphan_reports),
              },
            ]"
          >
            <span>
              {{
                check.orphan_reports
                  ? '存在缺少报表汇总的明细'
                  : check.difference === null
                    ? '明细待补全'
                    : check.mismatched_reports
                      ? '明细存在差额'
                      : '报表与明细金额一致'
              }}
            </span>
            <HelpTooltip
              :text="`${check.report_count} 份报表；${check.missing_reports} 份缺少完整明细，${check.mismatched_reports} 份有差异。报表减明细差额：${check.difference === null ? '暂不可计算' : formatDecimalAmount(check.difference, check.currency)}。核对包括未归属订单的费用；参考税额不会重复扣除。`"
            />
          </div>
        </div>
      </article>
      <p
        v-if="!accounts.length"
        class="dashboard-empty"
      >
        {{ loading ? '正在读取账户资金…' : '请先添加并授权店铺' }}
      </p>
      <p
        v-if="error"
        class="account-error"
        role="alert"
      >
        {{ error }}
      </p>
    </div>
  </section>
</template>
