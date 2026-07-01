<script setup>
import { RouterView } from 'vue-router'
import { ref, onMounted, provide } from 'vue'
import Navbar from '@/components/layout/Navbar.vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import { registerServiceWorker, onForegroundMessage } from '@/services/pushNotifications'

const isDarkMode = ref(false)
const isSidebarOpen = ref(true)

const toggleDarkMode = () => {
  isDarkMode.value = !isDarkMode.value
  localStorage.setItem('darkMode', isDarkMode.value)
  document.documentElement.classList.toggle('dark', isDarkMode.value)
}

const toggleSidebar = () => {
  isSidebarOpen.value = !isSidebarOpen.value
}

onMounted(async () => {
  // Check for saved dark mode preference
  const savedDarkMode = localStorage.getItem('darkMode')
  if (savedDarkMode !== null) {
    isDarkMode.value = savedDarkMode === 'true'
  } else {
    isDarkMode.value = window.matchMedia('(prefers-color-scheme: dark)').matches
  }
  document.documentElement.classList.toggle('dark', isDarkMode.value)
  
  // Handle responsive sidebar
  if (window.innerWidth < 1024) {
    isSidebarOpen.value = false
  }
  
  // Register Firebase messaging service worker
  try {
    await registerServiceWorker()
    console.log('[App] Firebase messaging SW registered')
    
    // Handle foreground messages (when app is open)
    onForegroundMessage((payload) => {
      console.log('[App] Foreground message:', payload)
      // Optionally show a toast notification here
    })
  } catch (error) {
    console.warn('[App] Service worker registration failed:', error)
  }
})

provide('darkMode', { isDarkMode, toggleDarkMode })
</script>

<template>
  <div class="min-h-screen flex flex-col w-full max-w-full overflow-x-hidden">
    <Navbar 
      :is-dark-mode="isDarkMode" 
      @toggle-dark-mode="toggleDarkMode"
      @toggle-sidebar="toggleSidebar"
    />
    
    <div class="flex flex-1 pt-16 w-full max-w-full">
      <Sidebar :is-open="isSidebarOpen" @close="isSidebarOpen = false" />

      <main
        class="flex-1 transition-all duration-300 w-full min-w-0"
        :class="isSidebarOpen ? 'lg:mr-64' : 'mr-0'"
      >
        <div class="p-4 sm:p-6 lg:p-8 w-full max-w-7xl mx-auto box-border">
          <RouterView v-slot="{ Component }">
            <transition name="page" mode="out-in">
              <component :is="Component" />
            </transition>
          </RouterView>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.page-enter-active,
.page-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
