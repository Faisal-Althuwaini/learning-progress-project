<script setup>
import { computed } from 'vue'

const props = defineProps({
  percentage: {
    type: Number,
    required: true,
    default: 0
  },
  size: {
    type: Number,
    default: 80
  },
  strokeWidth: {
    type: Number,
    default: 6
  },
  showLabel: {
    type: Boolean,
    default: true
  }
})

const radius = computed(() => (props.size - props.strokeWidth) / 2)
const circumference = computed(() => 2 * Math.PI * radius.value)
const strokeDashoffset = computed(() => 
  circumference.value - (props.percentage / 100) * circumference.value
)

const progressColor = computed(() => {
  if (props.percentage >= 70) return '#18181b' // dark
  if (props.percentage >= 30) return '#52525b' // medium
  return '#a1a1aa' // light
})

const bgColor = computed(() => {
  return 'rgba(24, 24, 27, 0.1)'
})
</script>

<template>
  <div 
    class="relative inline-flex items-center justify-center"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <svg 
      :width="size" 
      :height="size" 
      class="transform -rotate-90"
    >
      <!-- Background Circle -->
      <circle
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        :stroke="bgColor"
        :stroke-width="strokeWidth"
        fill="none"
      />
      <!-- Progress Circle -->
      <circle
        :cx="size / 2"
        :cy="size / 2"
        :r="radius"
        :stroke="progressColor"
        :stroke-width="strokeWidth"
        fill="none"
        stroke-linecap="round"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="strokeDashoffset"
        class="transition-all duration-700 ease-out"
      />
    </svg>
    <!-- Center Label -->
    <div 
      v-if="showLabel"
      class="absolute inset-0 flex items-center justify-center"
    >
      <span 
        class="font-bold"
        :class="[
          size >= 80 ? 'text-lg' : 'text-sm',
          'text-zinc-900 dark:text-white'
        ]"
      >
        {{ percentage }}%
      </span>
    </div>
  </div>
</template>
