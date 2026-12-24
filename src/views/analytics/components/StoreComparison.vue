<script setup lang="ts">
import type { OrderStatistics } from '../../../types/wb'
defineProps<{ stores: OrderStatistics['stores'] }>()
</script>

<template>
  <section class="panel store-comparison">
    <div class="dashboard-panel-heading">
      <h2>店铺对比</h2>
      <span class="dashboard-meta">当前筛选范围</span>
    </div>
    <div class="table-scroll">
      <table>
        <thead>
          <tr>
            <th>店铺</th>
            <th>订单量</th>
            <th>已签收</th>
            <th>已取消</th>
            <th>拒收 / 退回</th>
            <th>签收占比</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="store in stores"
            :key="store.store_id"
          >
            <td>{{ store.name }}</td>
            <td>{{ store.count }}</td>
            <td>{{ store.sold }}</td>
            <td>{{ store.canceled }}</td>
            <td>{{ store.returned }}</td>
            <td>{{ store.count ? ((store.sold / store.count) * 100).toFixed(1) : '0.0' }}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
