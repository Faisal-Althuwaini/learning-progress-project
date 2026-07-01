<script setup>
defineProps({
  lectures: {
    type: Array,
    required: true,
    default: () => []
  }
})
</script>

<template>
  <div class="border-t border-slate-200 dark:border-slate-700">
    <div 
      v-for="lecture in lectures" 
      :key="lecture.id"
      class="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors"
      :class="{ 'bg-success-50/50 dark:bg-success-900/10': lecture.completed }"
    >
      <!-- Checkbox -->
      <div 
        class="checkbox-completed flex-shrink-0"
        :class="lecture.completed ? 'checked' : 'unchecked'"
      >
        <svg 
          v-if="lecture.completed" 
          class="w-3 h-3" 
          fill="currentColor" viewBox="0 0 20 20"
        >
          <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
        </svg>
      </div>

      <!-- Lecture Info -->
      <div class="flex-1 min-w-0">
        <p 
          class="text-sm truncate"
          :class="lecture.completed 
            ? 'text-slate-500 dark:text-slate-400' 
            : 'text-slate-700 dark:text-slate-200'"
        >
          <span class="text-slate-400 dark:text-slate-500 mr-2">{{ lecture.lectureOrder }}.</span>
          {{ lecture.title }}
        </p>
      </div>

      <!-- Duration -->
      <div class="flex-shrink-0 flex items-center gap-2">
        <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span class="text-xs font-mono text-slate-500 dark:text-slate-400">
          {{ lecture.duration || '--:--' }}
        </span>
      </div>
    </div>

    <!-- Empty State -->
    <div 
      v-if="lectures.length === 0"
      class="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400"
    >
      لا توجد محاضرات في هذا القسم
    </div>
  </div>
</template>
