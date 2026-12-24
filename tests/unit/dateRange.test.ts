import assert from 'node:assert/strict'
import test from 'node:test'
import { calendarDays, presetRange } from '../../src/utils/dateRange.ts'
import { formatDecimalAmount } from '../../src/utils/finance.ts'

test('quick ranges include both boundaries and cross year boundaries', () => {
  const today = new Date(2026, 0, 3)
  assert.deepEqual(presetRange('7days', today), ['2025-12-28', '2026-01-03'])
  assert.deepEqual(presetRange('yesterday', today), ['2026-01-02', '2026-01-02'])
  assert.deepEqual(presetRange('all', today), ['', ''])
})

test('calendar starts on Monday and preserves leap day', () => {
  const days = calendarDays(2024, 1)
  assert.equal(days.length, 42)
  assert.equal(days[0].key, '2024-01-29')
  assert.ok(days.some((day) => day.key === '2024-02-29' && day.inMonth))
})

test('financial formatting preserves decimal precision for large amounts', () => {
  assert.equal(
    formatDecimalAmount('9007199254740993.125000', 'CNY'),
    'CNY 9,007,199,254,740,993.125',
  )
  assert.equal(formatDecimalAmount('-12.50', 'CNY'), 'CNY -12.50')
})

test('three-month reconciliation range follows calendar months and clamps month ends', () => {
  assert.deepEqual(presetRange('3months', new Date(2026, 11, 24)), ['2026-09-24', '2026-12-24'])
  assert.deepEqual(presetRange('3months', new Date(2026, 4, 31)), ['2026-02-28', '2026-05-31'])
})
