<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

import { ChevronLeft, ChevronRight, Expand, ImageOff, Play, X } from 'lucide-vue-next'

import type { Product } from '../../../types/wb'

import { mediaUrl, productPhotos } from '../../../utils/productMedia'

import ProductVideoPlayer from './ProductVideoPlayer.vue'

const props = defineProps<{ product: Product }>()

const photos = computed(() => productPhotos(props.product))

const video = computed(() => mediaUrl(props.product.video))

const selected = ref(0)

const mode = ref<'photos' | 'video'>('photos')

const enlarged = ref(false)
const lightbox = ref<HTMLElement | null>(null)
watch(enlarged, async (value) => {
  if (value) {
    await nextTick()
    lightbox.value?.querySelector<HTMLButtonElement>('button')?.focus()
  }
})

function move(direction: number) {
  selected.value = (selected.value + direction + photos.value.length) % photos.value.length
}

function closePreview(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    enlarged.value = false
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    move(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    move(1)
  }
}
</script>

<template>
  <div class="product-media-gallery">
    <div class="media-tabs">
      <button
        :class="{ active: mode === 'photos' }"
        @click="mode = 'photos'"
      >
        商品图片 {{ photos.length }}
      </button>

      <button
        v-if="video"
        :class="{ active: mode === 'video' }"
        @click="mode = 'video'"
      >
        <Play :size="12" />
        商品视频
      </button>
    </div>

    <template v-if="mode === 'photos'">
      <div
        v-if="photos.length"
        class="gallery-main"
      >
        <button
          v-if="photos.length > 1"
          class="gallery-arrow previous"
          aria-label="上一张商品图片"
          @click="move(-1)"
        >
          <ChevronLeft :size="18" />
        </button>

        <button
          class="gallery-image-button"
          aria-label="放大当前商品图片"
          @click="enlarged = true"
        >
          <img
            :src="photos[selected]"
            :alt="`商品图片 ${selected + 1}`"
            referrerpolicy="no-referrer"
          />
        </button>

        <button
          v-if="photos.length > 1"
          class="gallery-arrow next"
          aria-label="下一张商品图片"
          @click="move(1)"
        >
          <ChevronRight :size="18" />
        </button>

        <span class="gallery-index">{{ selected + 1 }} / {{ photos.length }}</span>

        <button
          class="gallery-expand"
          aria-label="预览大图"
          @click="enlarged = true"
        >
          <Expand :size="15" />
        </button>
      </div>

      <div
        v-else
        class="gallery-empty"
      >
        <ImageOff :size="28" />
        <p>接口未返回商品图片</p>
      </div>

      <div class="gallery-thumbnails">
        <button
          v-for="(photo, index) in photos"
          :key="photo"
          :class="{ active: selected === index }"
          :aria-label="`查看第 ${index + 1} 张图片`"
          @click="selected = index"
        >
          <img
            :src="photo"
            alt=""
            loading="lazy"
            referrerpolicy="no-referrer"
          />
        </button>
      </div>
    </template>

    <ProductVideoPlayer
      v-else-if="video"
      :src="video"
    />

    <p
      v-if="!video"
      class="media-caption"
    >
      接口未返回商品视频
    </p>

    <div
      v-if="enlarged"
      ref="lightbox"
      class="image-lightbox"
      role="dialog"
      aria-modal="true"
      aria-label="商品大图预览"
      tabindex="0"
      @click.self="enlarged = false"
      @keydown="closePreview"
    >
      <button
        class="lightbox-close"
        aria-label="关闭大图"
        @click="enlarged = false"
      >
        <X :size="22" />
      </button>

      <button
        v-if="photos.length > 1"
        class="lightbox-prev"
        aria-label="上一张大图"
        @click="move(-1)"
      >
        <ChevronLeft :size="30" />
      </button>

      <img
        :src="photos[selected]"
        :alt="`商品大图 ${selected + 1}`"
        referrerpolicy="no-referrer"
      />

      <button
        v-if="photos.length > 1"
        class="lightbox-next"
        aria-label="下一张大图"
        @click="move(1)"
      >
        <ChevronRight :size="30" />
      </button>

      <span>{{ selected + 1 }} / {{ photos.length }}</span>
    </div>
  </div>
</template>
