<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCourseStore } from '@/stores/courseStore'
import CourseCard from '@/components/course/CourseCard.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const store = useCourseStore()
const route = useRoute()
const router = useRouter()

// State
const searchQuery = ref('')
const activeFilter = ref('all')
const sortBy = ref('progress')
const sortOrder = ref('desc')

// Filters
const filters = [
  { id: 'all', label: 'الكل', count: () => store.courses.length },
  { id: 'inProgress', label: 'قيد التنفيذ', count: () => store.inProgressCourses.length },
  { id: 'completed', label: 'مكتملة', count: () => store.completedCourses.length },
  { id: 'notStarted', label: 'لم تبدأ', count: () => store.notStartedCourses.length },
]

// Sort options
const sortOptions = [
  { value: 'progress', label: 'التقدّم' },
  { value: 'title', label: 'الاسم' },
  { value: 'updated', label: 'آخر تحديث' },
]

// Load initial filter from URL
onMounted(async () => {
  if (route.query.filter) {
    activeFilter.value = route.query.filter
  }
  await store.fetchCourses()
})

// Sync filter to URL
watch(activeFilter, (newVal) => {
  router.replace({ 
    query: newVal !== 'all' ? { filter: newVal } : {} 
  })
})

// Filtered courses
const filteredCourses = computed(() => {
  let result = [...store.courses]

  // Apply search filter
  if (searchQuery.value.trim()) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(course => 
      course.title.toLowerCase().includes(query)
    )
  }

  // Apply status filter
  switch (activeFilter.value) {
    case 'inProgress':
      result = result.filter(c => c.progressPercentage > 0 && c.progressPercentage < 100)
      break
    case 'completed':
      result = result.filter(c => c.progressPercentage === 100)
      break
    case 'notStarted':
      result = result.filter(c => c.progressPercentage === 0)
      break
  }

  // Apply sorting
  result.sort((a, b) => {
    let comparison = 0
    switch (sortBy.value) {
      case 'progress':
        comparison = a.progressPercentage - b.progressPercentage
        break
      case 'title':
        comparison = a.title.localeCompare(b.title)
        break
      case 'updated':
        comparison = new Date(a.lastScrapedAt || a.updatedAt) - new Date(b.lastScrapedAt || b.updatedAt)
        break
    }
    return sortOrder.value === 'desc' ? -comparison : comparison
  })

  return result
})

// Debounced search
let searchTimeout
const handleSearch = (e) => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    searchQuery.value = e.target.value
  }, 300)
}

// Toggle sort order
const toggleSortOrder = () => {
  sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc'
}
</script>

<template>
  <div class="space-y-4 sm:space-y-6 w-full max-w-full overflow-hidden">
    <!-- Header -->
    <div>
      <h1 class="text-2xl sm:text-3xl font-bold font-display gradient-text">
        جميع الدورات
      </h1>
      <p class="text-slate-600 dark:text-slate-400 mt-1">
        {{ store.courses.length }} دورة مُتابَعة
      </p>
    </div>

    <!-- Filters & Search -->
    <div class="card-static p-3 sm:p-4">
      <div class="flex flex-col gap-3 sm:gap-4">
        <!-- Search -->
        <div class="relative">
          <svg class="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            :value="searchQuery"
            @input="handleSearch"
            placeholder="ابحث عن دورة..."
            class="input pr-10"
          />
        </div>

        <!-- Filter Pills - Scrollable on mobile -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1 -mx-3 px-3 sm:mx-0 sm:px-0 scrollbar-hide">
          <button
            v-for="filter in filters"
            :key="filter.id"
            @click="activeFilter = filter.id"
            class="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all flex-shrink-0"
            :class="activeFilter === filter.id 
              ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-md' 
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'"
          >
            {{ filter.label }}
            <span 
              class="px-1.5 py-0.5 rounded-md text-xs"
              :class="activeFilter === filter.id 
                ? 'bg-white/20' 
                : 'bg-slate-200 dark:bg-slate-600'"
            >
              {{ filter.count() }}
            </span>
          </button>
        </div>

        <!-- Sort -->
        <div class="flex items-center gap-2">
          <select
            v-model="sortBy"
            class="input py-2 pr-8 flex-1 sm:flex-none"
          >
            <option v-for="option in sortOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
          <button
            @click="toggleSortOrder"
            class="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors flex-shrink-0"
            :title="sortOrder === 'asc' ? 'تصاعدي' : 'تنازلي'"
          >
            <svg 
              class="w-5 h-5 text-slate-600 dark:text-slate-300 transition-transform"
              :class="{ 'rotate-180': sortOrder === 'asc' }"
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <LoadingSpinner v-if="store.loading && store.courses.length === 0" text="جارٍ تحميل الدورات..." />

    <!-- Empty State -->
    <EmptyState
      v-else-if="!store.loading && store.courses.length === 0"
      icon="book"
      title="لا توجد دورات مضافة بعد"
      message="ثبّت إضافة المتصفح وزامن دوراتك في يوديمي لتبدأ في تتبّع تقدّمك."
    />

    <!-- No Results -->
    <EmptyState
      v-else-if="filteredCourses.length === 0"
      icon="search"
      title="لا توجد نتائج"
      message="حاول تعديل البحث أو الفلتر للعثور على ما تبحث عنه."
      action-text="مسح الفلاتر"
      @action="searchQuery = ''; activeFilter = 'all'"
    />

    <!-- Course Grid -->
    <div 
      v-else
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6"
    >
      <CourseCard
        v-for="course in filteredCourses"
        :key="course.id"
        :course="course"
        class="animate-fade-in"
      />
    </div>

    <!-- Results Count -->
    <div v-if="filteredCourses.length > 0" class="text-center text-sm text-slate-500 dark:text-slate-400">
      عرض {{ filteredCourses.length }} من {{ store.courses.length }} دورة
    </div>
  </div>
</template>
