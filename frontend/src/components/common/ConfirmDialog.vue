<script setup>
defineProps({
  isOpen: {
    type: Boolean,
    required: true
  },
  title: {
    type: String,
    default: 'تأكيد الإجراء'
  },
  message: {
    type: String,
    default: 'هل أنت متأكد من المتابعة؟'
  },
  confirmText: {
    type: String,
    default: 'تأكيد'
  },
  cancelText: {
    type: String,
    default: 'إلغاء'
  },
  variant: {
    type: String,
    default: 'danger',
    validator: (val) => ['danger', 'warning', 'primary'].includes(val)
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div 
        v-if="isOpen"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <!-- Backdrop -->
        <div 
          class="absolute inset-0 bg-black/50 backdrop-blur-sm"
          @click="!loading && emit('cancel')"
        />
        
        <!-- Dialog -->
        <div class="relative w-full max-w-md bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden animate-scale-in">
          <!-- Header -->
          <div class="px-6 pt-6">
            <div class="flex items-center gap-4">
              <div 
                class="w-12 h-12 rounded-xl flex items-center justify-center"
                :class="{
                  'bg-danger-100 dark:bg-danger-900/30': variant === 'danger',
                  'bg-warning-100 dark:bg-warning-900/30': variant === 'warning',
                  'bg-zinc-100 dark:bg-zinc-800': variant === 'primary'
                }"
              >
                <svg 
                  v-if="variant === 'danger'"
                  class="w-6 h-6 text-danger-500"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <svg 
                  v-else-if="variant === 'warning'"
                  class="w-6 h-6 text-warning-500"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <svg 
                  v-else
                  class="w-6 h-6 text-zinc-700 dark:text-zinc-300"
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <h3 class="text-lg font-semibold text-slate-900 dark:text-white">{{ title }}</h3>
              </div>
            </div>
          </div>
          
          <!-- Content -->
          <div class="px-6 py-4">
            <p class="text-slate-600 dark:text-slate-300">{{ message }}</p>
          </div>
          
          <!-- Actions -->
          <div class="px-6 pb-6 flex gap-3 justify-end">
            <button 
              @click="emit('cancel')"
              :disabled="loading"
              class="btn-secondary"
            >
              {{ cancelText }}
            </button>
            <button 
              @click="emit('confirm')"
              :disabled="loading"
              :class="{
                'btn-danger': variant === 'danger',
                'btn bg-warning-500 text-white hover:bg-warning-600': variant === 'warning',
                'btn-primary': variant === 'primary'
              }"
            >
              <svg v-if="loading" class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {{ confirmText }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
