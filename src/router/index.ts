import { createRouter, createWebHashHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      component: () => import('../views/login/index.vue'),
    },
    {
      path: '/',
      component: () => import('../layouts/AdminLayout.vue'),
      redirect: '/stores',
      children: [
        {
          path: 'analytics',
          component: () => import('../views/analytics/index.vue'),
          meta: { title: '订单统计' },
        },
        {
          path: 'stores',
          component: () => import('../views/stores/index.vue'),
          meta: { title: '店铺管理', description: '连接你的店铺，让数据井然有序。' },
        },
        {
          path: 'products',
          component: () => import('../views/products/index.vue'),
          meta: { title: '商品管理', description: '统一查看各店铺的商品、规格与条码。' },
        },
        {
          path: 'orders',
          component: () => import('../views/orders/index.vue'),
          meta: { title: '订单管理', description: '跟进每一笔 FBS 订单的最新状态。' },
        },
        {
          path: 'sync',
          component: () => import('../views/sync/index.vue'),
          meta: { title: '同步记录', description: '查看同步进度，继续未完成的任务。' },
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/stores' },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!auth.authenticated && to.path !== '/login') return '/login'
  if (auth.authenticated && to.path === '/login') return '/stores'
})
