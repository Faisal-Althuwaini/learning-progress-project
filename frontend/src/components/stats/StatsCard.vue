<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  value: {
    type: [String, Number],
    required: true
  },
  subtitle: {
    type: String,
    default: ''
  },
  icon: {
    type: String,
    default: 'chart'
  },
  color: {
    type: String,
    default: 'black',
    validator: (val) => ['black', 'green', 'blue', 'orange', 'red'].includes(val)
  },
  trend: {
    type: Object,
    default: null
    // { value: 5, isPositive: true }
  }
})

const colorClasses = {
  black: {
    bg: 'bg-zinc-100 dark:bg-zinc-800',
    text: 'text-zinc-600 dark:text-zinc-400',
    icon: 'text-zinc-700 dark:text-zinc-300'
  },
  green: {
    bg: 'bg-success-100 dark:bg-success-900/30',
    text: 'text-success-600 dark:text-success-400',
    icon: 'text-success-500'
  },
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    text: 'text-blue-600 dark:text-blue-400',
    icon: 'text-blue-500'
  },
  orange: {
    bg: 'bg-warning-100 dark:bg-warning-900/30',
    text: 'text-warning-600 dark:text-warning-400',
    icon: 'text-warning-500'
  },
  red: {
    bg: 'bg-danger-100 dark:bg-danger-900/30',
    text: 'text-danger-600 dark:text-danger-400',
    icon: 'text-danger-500'
  }
}
</script>

<template>
  <div class="card-static stats-card p-5 hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300">
    <div class="flex items-start justify-between">
      <div class="flex-1">
        <p class="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">
          {{ title }}
        </p>
        <p class="text-3xl font-bold text-slate-900 dark:text-white font-display">
          {{ value }}
        </p>
        <p v-if="subtitle" class="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {{ subtitle }}
        </p>
        <!-- Trend -->
        <div v-if="trend" class="mt-2 flex items-center gap-1">
          <svg 
            v-if="trend.isPositive"
            class="w-4 h-4 text-success-500" 
            fill="currentColor" viewBox="0 0 20 20"
          >
            <path fill-rule="evenodd" d="M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" clip-rule="evenodd" />
          </svg>
          <svg 
            v-else
            class="w-4 h-4 text-danger-500" 
            fill="currentColor" viewBox="0 0 20 20"
          >
            <path fill-rule="evenodd" d="M12 13a1 1 0 100 2h5a1 1 0 001-1V9a1 1 0 10-2 0v2.586l-4.293-4.293a1 1 0 00-1.414 0L8 9.586 3.707 5.293a1 1 0 00-1.414 1.414l5 5a1 1 0 001.414 0L11 9.414 14.586 13H12z" clip-rule="evenodd" />
          </svg>
          <span 
            class="text-xs font-medium"
            :class="trend.isPositive ? 'text-success-600' : 'text-danger-600'"
          >
            {{ trend.value }}%
          </span>
        </div>
      </div>
      <div 
        class="w-12 h-12 rounded-xl flex items-center justify-center"
        :class="colorClasses[color].bg"
      >
        <!-- Book Icon -->
        <svg v-if="icon === 'book'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
        <!-- Check Icon -->
        <svg v-else-if="icon === 'check'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <!-- Chart Icon -->
        <svg v-else-if="icon === 'chart'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        <!-- Play Icon -->
        <svg v-else-if="icon === 'play'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <!-- Trophy Icon -->
        <svg v-else-if="icon === 'trophy'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <!-- Target Icon -->
        <svg v-else-if="icon === 'target'" class="w-6 h-6" :class="colorClasses[color].icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      </div>
    </div>
  </div>
</template>
