<script setup lang="ts">
import { Info, X } from 'lucide-vue-next'
import { useNotification } from '../../composables/useNotification'

const { message, dismiss } = useNotification()
</script>

<template>
  <Transition name="toast">
    <div
      v-if="message"
      class="toast-message"
      role="status"
    >
      <Info :size="18" />
      <span>{{ message }}</span>
      <button
        aria-label="关闭提示"
        @click="dismiss"
      >
        <X :size="16" />
      </button>
    </div>
  </Transition>
</template>
