<script setup>
import { ref } from 'vue'
import LectureList from './LectureList.vue'

defineProps({
  sections: {
    type: Array,
    required: true,
    default: () => []
  }
})

const expandedSections = ref(new Set())

const toggleSection = (sectionId) => {
  if (expandedSections.value.has(sectionId)) {
    expandedSections.value.delete(sectionId)
  } else {
    expandedSections.value.add(sectionId)
  }
}

const isExpanded = (sectionId) => expandedSections.value.has(sectionId)

const expandAll = () => {
  expandedSections.value = new Set()
}

const collapseAll = (sections) => {
  expandedSections.value = new Set(sections.map(s => s.id))
}
</script>

<template>
  <div class="space-y-3">
    <!-- Section Controls -->
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-slate-900 dark:text-white">
        محتوى الدورة
      </h3>
      <div class="flex gap-2">
        <button
          @click="collapseAll(sections)"
          class="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          توسيع الكل
        </button>
        <span class="text-zinc-300 dark:text-zinc-600">|</span>
        <button
          @click="expandAll"
          class="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          طيّ الكل
        </button>
      </div>
    </div>

    <!-- Sections -->
    <div 
      v-for="section in sections" 
      :key="section.id"
      class="card-static overflow-hidden"
    >
      <!-- Section Header -->
      <button
        @click="toggleSection(section.id)"
        class="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div 
            class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            :class="section.completedLectures === section.totalLectures 
              ? 'bg-success-100 dark:bg-success-900/30' 
              : 'bg-slate-100 dark:bg-slate-700'"
          >
            <svg 
              v-if="section.completedLectures === section.totalLectures"
              class="w-4 h-4 text-success-600 dark:text-success-400" 
              fill="currentColor" viewBox="0 0 20 20"
            >
              <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
            </svg>
            <span v-else class="text-sm font-medium text-slate-600 dark:text-slate-300">
              {{ section.sectionOrder }}
            </span>
          </div>
          <div class="min-w-0 text-left">
            <h4 class="font-medium text-slate-900 dark:text-white truncate">
              {{ section.title }}
            </h4>
            <p class="text-sm text-slate-500 dark:text-slate-400">
              {{ section.completedLectures }} / {{ section.totalLectures }} محاضرة
            </p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <!-- Progress Bar (mini) -->
          <div class="hidden sm:block w-24">
            <div class="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
              <div 
                class="h-full rounded-full transition-all duration-500"
                :class="section.completedLectures === section.totalLectures 
                  ? 'bg-zinc-900 dark:bg-white' 
                  : 'bg-zinc-400 dark:bg-zinc-600'"
                :style="{ width: `${section.totalLectures > 0 ? (section.completedLectures / section.totalLectures) * 100 : 0}%` }"
              />
            </div>
          </div>
          <!-- Chevron -->
          <svg 
            class="w-5 h-5 text-slate-400 transition-transform duration-200"
            :class="{ 'rotate-180': isExpanded(section.id) }"
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      <!-- Lectures (Accordion Content) -->
      <Transition name="accordion">
        <div v-if="isExpanded(section.id)">
          <LectureList :lectures="section.lectures || []" />
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.accordion-enter-active,
.accordion-leave-active {
  transition: all 0.3s ease-out;
  overflow: hidden;
}

.accordion-enter-from,
.accordion-leave-to {
  max-height: 0;
  opacity: 0;
}

.accordion-enter-to,
.accordion-leave-from {
  max-height: 1000px;
  opacity: 1;
}
</style>
