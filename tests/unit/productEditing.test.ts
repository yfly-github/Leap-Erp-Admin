import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createProductForm,
  productChanges,
  createProductRequest,
} from '../../src/utils/productEditing.ts'
import type { Product } from '../../src/types/wb.ts'

const original: Product = {
  store_id: 1,
  nmID: 7,
  title: 'Title',
  vendorCode: 'SKU-7',
  description: 'Keep me',
  brand: 'Brand',
  card_status: 'active',
  synced_at: '2026-12-23T00:00:00Z',
  dimensions: { length: 1, width: 2, height: 3, weightBrutto: 0.5 },
  characteristics: [
    { id: 1, name: 'Numeric', value: [12] },
    { id: 2, name: 'Text', value: ['0123'] },
  ],
}

test('editing one field submits a minimal patch without erasing other fields', () => {
  const form = createProductForm(original)
  form.title = 'New title'
  assert.deepEqual(productChanges(original, form), { title: 'New title' })
  assert.equal(original.title, 'Title')
})

test('attribute edits preserve numeric values and string barcodes', () => {
  const form = createProductForm(original)
  form.attributes[0].text = '13\n14'
  assert.deepEqual(productChanges(original, form).characteristics, [
    { id: 1, value: [13, 14] },
    { id: 2, value: ['0123'] },
  ])
  form.attributes[0].text = 'not a number'
  assert.throws(() => productChanges(original, form), /需要填写数字/)
})

test('incomplete dimensions and unchanged forms cannot be submitted', () => {
  const form = createProductForm(original)
  assert.throws(() => productChanges(original, form), /尚未修改/)
  form.dimensions.length = ''
  assert.throws(() => productChanges(original, form), /完整填写/)
})

test('request ids survive an identical retry and change with the edited body', () => {
  const makeRequest = createProductRequest()
  const first = makeRequest({ revision: 'a', changes: { title: 'One' } })
  const retry = makeRequest({ revision: 'a', changes: { title: 'One' } })
  const changed = makeRequest({ revision: 'a', changes: { title: 'Two' } })
  assert.equal(first.request_id, retry.request_id)
  assert.notEqual(first.request_id, changed.request_id)
})
