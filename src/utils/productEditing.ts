import type { Product } from '../types/wb'
import type { ProductChanges } from '../types/products'

export const dimensionFields = [
  { key: 'length', label: '包装长（cm）' },
  { key: 'width', label: '包装宽（cm）' },
  { key: 'height', label: '包装高（cm）' },
  { key: 'weightBrutto', label: '包装重量（kg）' },
] as const

export function createProductForm(card: Product) {
  return {
    title: card.title || '',
    vendorCode: card.vendorCode || '',
    brand: card.brand || '',
    description: card.description || '',
    dimensions: {
      length: card.dimensions?.length ?? '',
      width: card.dimensions?.width ?? '',
      height: card.dimensions?.height ?? '',
      weightBrutto: card.dimensions?.weightBrutto ?? '',
    },
    attributes: (card.characteristics || []).map((item) => ({
      id: item.id,
      name: item.name || `属性 ${item.id}`,
      text: item.value.map(String).join('\n'),
      numeric: item.value.length > 0 && item.value.every((value) => typeof value === 'number'),
    })),
  }
}
export type ProductForm = ReturnType<typeof createProductForm>

export function productChanges(card: Product, form: ProductForm): ProductChanges {
  const result: ProductChanges = {}
  for (const key of ['title', 'vendorCode', 'brand', 'description'] as const) {
    if (form[key] !== (card[key] || '')) result[key] = form[key]
  }
  if (result.title !== undefined && (!result.title.trim() || [...result.title].length > 60)) {
    throw new Error('商品标题不能为空，且最多 60 个字符')
  }
  if (result.vendorCode !== undefined && !result.vendorCode.trim())
    throw new Error('商家编码不能为空')
  if (form.description.length > 5000 && result.description !== undefined)
    throw new Error('商品描述最多 5000 个字符')
  const original = createProductForm(card)
  if (dimensionFields.some(({ key }) => form.dimensions[key] !== original.dimensions[key])) {
    const dimensions = {} as NonNullable<ProductChanges['dimensions']>
    for (const { key } of dimensionFields) {
      const value = form.dimensions[key]
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
        throw new Error('修改包装尺寸时，请完整填写四项非负数字')
      }
      dimensions[key] = value
    }
    result.dimensions = dimensions
  }
  if (form.attributes.some((item, index) => item.text !== original.attributes[index]?.text)) {
    result.characteristics = form.attributes.map((item, index) => {
      if (item.text === original.attributes[index]?.text) {
        return { id: item.id, value: card.characteristics![index].value }
      }
      const values = item.text
        .split('\n')
        .map((value) => value.trim())
        .filter(Boolean)
      if (item.numeric && values.some((value) => !Number.isFinite(Number(value)))) {
        throw new Error(`${item.name} 需要填写数字，每行一个值`)
      }
      return { id: item.id, value: item.numeric ? values.map(Number) : values }
    })
  }
  if (!Object.keys(result).length) throw new Error('尚未修改商品资料')
  return result
}

/** Reuse an id for an identical retry after an HTTP response was lost. */
export function createProductRequest() {
  let previous = ''
  let requestId = ''
  return (body: object) => {
    const fingerprint = JSON.stringify(body)
    if (fingerprint !== previous) {
      previous = fingerprint
      requestId = crypto.randomUUID()
    }
    return { ...body, request_id: requestId }
  }
}
