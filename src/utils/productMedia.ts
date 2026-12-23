import type { Product } from '../types/wb'

export function mediaUrl(value?: string | null) {
  if (!value) return ''
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) ? url.href : ''
  } catch {
    return ''
  }
}

export function productPhotos(product: Product) {
  return [
    ...new Set(
      (product.photos || [])
        .map((photo) => mediaUrl(photo.big || photo.c516x688 || photo.c246x328 || photo.square))
        .filter(Boolean),
    ),
  ]
}
