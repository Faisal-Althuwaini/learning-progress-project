<script setup>
defineProps({
  message: {
    type: String,
    required: true
  },
  title: {
    type: String,
    default: 'خطأ'
  },
  dismissible: {
    type: Boolean,
    default: true
  },
  retryText: {
    type: String,
    default: 'حاول مجدداً'
  },
  showRetry: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['dismiss', 'retry'])
</script>

<template>
  <div class="rounded-xl bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800 p-4">
    <div class="flex gap-3">
      <div class="flex-shrink-0">
        <svg class="w-5 h-5 text-danger-500" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
        </svg>
      </div>
      <div class="flex-1">
        <h3 class="text-sm font-medium text-danger-800 dark:text-danger-200">{{ title }}</h3>
        <p class="mt-1 text-sm text-danger-700 dark:text-danger-300">{{ message }}</p>
        <div v-if="showRetry" class="mt-3">
          <button 
            @click="emit('retry')"
            class="btn btn-sm bg-danger-100 dark:bg-danger-900/30 text-danger-700 dark:text-danger-300 hover:bg-danger-200 dark:hover:bg-danger-900/50"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            {{ retryText }}
          </button>
        </div>
      </div>
      <button 
        v-if="dismissible"
        @click="emit('dismiss')"
        class="flex-shrink-0 p-1 hover:bg-danger-100 dark:hover:bg-danger-900/30 rounded-lg transition-colors"
      >
        <svg class="w-4 h-4 text-danger-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  </div>
</template>
