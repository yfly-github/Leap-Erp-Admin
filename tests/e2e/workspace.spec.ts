import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

function adminPassword() {
  const configuration = readFileSync('D:/python/Leap-Erp/.env', 'utf8')
  const value = configuration.match(/^WB_ADMIN_TOKEN=(.+)$/m)?.[1].trim()
  if (!value) throw new Error('WB_ADMIN_TOKEN is missing')
  return value
}

test('real MySQL data is browsable across stores, products, orders and sync records', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await page.goto('/')
  await expect(page.getByRole('heading', { name: '欢迎回来' })).toBeVisible()
  await page.getByLabel('后台访问口令', { exact: true }).fill(adminPassword())
  await page.getByRole('button', { name: '进入工作台' }).click()
  await expect(page.getByRole('heading', { name: '我的店铺' })).toBeVisible()
  await expect(page.getByText('WB 中国店铺', { exact: true }).first()).toBeVisible()

  await page.getByRole('link', { name: '商品管理', exact: true }).click()
  await expect(page.getByRole('heading', { name: '商品列表' })).toContainText('商品列表')
  await page.getByLabel('搜索商品').fill('does-not-exist-test-query')
  await expect(page.getByRole('heading', { name: '没有匹配的商品' })).toBeVisible()
  await page.getByLabel('搜索商品').fill('')
  await expect(page.locator('tbody tr')).toHaveCount(20)
  await page.getByRole('button', { name: '查看详情', exact: true }).first().click()
  await expect(page.getByRole('dialog', { name: '商品详情' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page.getByText(/第 2 \/ \\d+ 页/)).toBeVisible()

  await page.getByLabel('当前店铺').selectOption({ label: 'WB 中国店铺' })
  await expect(page.getByText(/第 1 \/ \\d+ 页/)).toBeVisible()

  await page.getByRole('link', { name: '订单管理', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'FBS 订单' })).toContainText('20')
  await page.getByRole('button', { name: '查看详情', exact: true }).first().click()
  await expect(page.getByRole('dialog', { name: '订单详情' })).toBeVisible()
  await page.getByRole('button', { name: '关闭详情' }).click()

  await page.getByRole('link', { name: '同步记录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '同步任务', exact: true })).toBeVisible()
  expect(await page.locator('tbody tr').count()).toBeGreaterThan(0)

  await page.getByRole('link', { name: /店铺管理/ }).click()
  await page.getByRole('button', { name: '添加店铺', exact: true }).first().click()
  await expect(page.getByRole('dialog', { name: '添加店铺' })).toBeVisible()
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/workspace.png', fullPage: true })

  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true })
  expect(errors).toEqual([])

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.getByRole('button', { name: /管理员/ }).click()
  await expect(page.getByRole('heading', { name: '欢迎回来' })).toBeVisible()
})
