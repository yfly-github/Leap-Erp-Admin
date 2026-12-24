import test from 'node:test'
import assert from 'node:assert/strict'
import { netAmountRange } from '../../src/utils/netAmountFilter.ts'

test('amount filters keep zero and negative inclusive boundaries', () => {
  assert.deepEqual(netAmountRange('-0.000001', '0'), { net_min: '-0.000001', net_max: '0' })
  assert.deepEqual(netAmountRange('0', '0'), { net_min: '0', net_max: '0' })
  assert.deepEqual(netAmountRange('-.5', ''), { net_min: '-0.5', net_max: undefined })
})

test('large decimal filter values retain exact precision', () => {
  assert.deepEqual(netAmountRange('9007199254740993.000001', '9007199254740993.000002'), {
    net_min: '9007199254740993.000001',
    net_max: '9007199254740993.000002',
  })
  assert.throws(
    () => netAmountRange('9007199254740993.000002', '9007199254740993.000001'),
    /最低金额/,
  )
})

test('empty, invalid and over-precision ranges cannot be applied', () => {
  for (const [min, max] of [
    ['', ''],
    ['1e3', ''],
    ['NaN', ''],
    ['1.0000001', ''],
    ['1000000000000000000', ''],
  ]) {
    assert.throws(() => netAmountRange(min, max))
  }
})
