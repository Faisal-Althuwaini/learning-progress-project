<script setup>
defineProps({
  size: {
    type: String,
    default: 'md',
    validator: (val) => ['sm', 'md', 'lg', 'xl'].includes(val)
  },
  overlay: {
    type: Boolean,
    default: false
  },
  text: {
    type: String,
    default: ''
  }
})

const sizeClasses = {
  sm: 'w-4 h-4 border-2',
  md: 'w-8 h-8 border-2',
  lg: 'w-12 h-12 border-3',
  xl: 'w-16 h-16 border-4'
}
</script>

<template>
  <div 
    v-if="overlay"
    class="fixed inset-0 z-50 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm"
  >
    <div class="flex flex-col items-center gap-4">
      <div 
        :class="[sizeClasses[size]]"
        class="rounded-full border-zinc-300 dark:border-zinc-700 border-t-zinc-900 dark:border-t-white animate-spin"
      />
      <p v-if="text" class="text-sm font-medium text-slate-600 dark:text-slate-300">{{ text }}</p>
    </div>
  </div>
  <div v-else class="flex flex-col items-center justify-center gap-3 py-8">
    <div 
      :class="[sizeClasses[size]]"
      class="rounded-full border-zinc-300 dark:border-zinc-700 border-t-zinc-900 dark:border-t-white animate-spin"
    />
    <p v-if="text" class="text-sm font-medium text-slate-600 dark:text-slate-300">{{ text }}</p>
  </div>
</template>
