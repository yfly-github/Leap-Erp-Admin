<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { X } from 'lucide-vue-next'

defineProps<{ title: string; panelClass?: string }>()
const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
let previous: HTMLElement | null = null
let originalOverflow = ''

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') emit('close')
  if (event.key !== 'Tab') return

  const focusable = [
    ...(panel.value?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), a[href], input, textarea, select, [tabindex="0"]',
    ) || []),
  ]
  const first = focusable[0]
  const last = focusable.at(-1)

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

onMounted(() => {
  previous = document.activeElement as HTMLElement | null
  originalOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  document.addEventListener('keydown', handleKeydown)
  closeButton.value?.focus()
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleKeydown)
  document.body.style.overflow = originalOverflow
  previous?.focus()
})
</script>

<template>
  <Teleport to="body">
    <div
      class="drawer-backdrop"
      @click.self="emit('close')"
    >
      <section
        ref="panel"
        :class="['drawer', panelClass]"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <header>
          <h2>{{ title }}</h2>
          <button
            ref="closeButton"
            class="icon-button"
            aria-label="关闭详情"
            @click="emit('close')"
          >
            <X :size="20" />
          </button>
        </header>
        <div
          v-if="$slots.navigation"
          class="drawer-navigation"
        >
          <slot name="navigation" />
        </div>
        <div class="drawer-body"><slot /></div>
      </section>
    </div>
  </Teleport>
</template>
