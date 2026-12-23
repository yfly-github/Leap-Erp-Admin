<script setup lang="ts">
import { nextTick, onUnmounted, ref, watch } from 'vue'
import type HlsType from 'hls.js'
import { mediaUrl } from '../../../utils/productMedia'

const props = defineProps<{ src: string }>()
const video = ref<HTMLVideoElement | null>(null)
const error = ref('')
let player: HlsType | undefined
let generation = 0

async function load() {
  const request = ++generation
  player?.destroy()
  player = undefined
  error.value = ''
  await nextTick()
  const element = video.value
  const source = mediaUrl(props.src)
  if (!element || !source) return

  if (
    !source.split('?')[0].endsWith('.m3u8') ||
    element.canPlayType('application/vnd.apple.mpegurl')
  ) {
    element.src = source
    return
  }

  const { default: Hls } = await import('hls.js')
  if (request !== generation) return
  if (!Hls.isSupported()) {
    error.value = '当前浏览器不支持此视频格式'
    return
  }

  player = new Hls()
  player.on(Hls.Events.ERROR, (_, data) => {
    if (data.fatal) error.value = '视频暂时无法播放，请重试或稍后查看'
  })
  player.loadSource(source)
  player.attachMedia(element)
}

watch(() => props.src, load, { immediate: true })
onUnmounted(() => {
  generation++
  player?.destroy()
})
</script>

<template>
  <div class="product-video">
    <video
      ref="video"
      controls
      playsinline
      preload="metadata"
      @error="error = '视频暂时无法播放'"
    />
    <div
      v-if="error"
      class="media-error"
    >
      <p>{{ error }}</p>
      <button
        class="text-button"
        @click="load"
      >
        重新加载
      </button>
    </div>
  </div>
</template>
