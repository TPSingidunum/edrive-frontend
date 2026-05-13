<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useColorMode } from '@vueuse/core'
import { useRouter } from 'vue-router'
import { checkMiddlewareStatus } from '@/services/MiddlewareService'
import { useUserStore } from '@/stores/UserStore'

const colorMode = useColorMode()
const router = useRouter()
const userStore = useUserStore()
const isDarkMode = ref(colorMode.value === 'dark')
const middlewareConnected = ref(false)
const initials = computed(() => {
  const name = userStore.getUsername || userStore.getEmail || 'User'
  return name.slice(0, 2).toUpperCase()
})

watch(isDarkMode, (newValue) => {
  colorMode.value = newValue ? 'dark' : 'light'
})

onMounted(async () => {
  middlewareConnected.value = await checkMiddlewareStatus()
  // Set up periodic check for middleware status
  setInterval(async () => {
    middlewareConnected.value = await checkMiddlewareStatus()
  }, 30000) // Check every 30 seconds
})

function logout() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  router.push('/login')
}

const items = computed(() => [
  [
    {
      label: 'Profile',
      icon: 'i-lucide-user',
      to: '/profile',
    },
  ],
  [
    {
      label: 'Appearance',
      icon: 'i-lucide-palette',
      type: 'label' as const,
    },
    {
      type: 'separator' as const,
    },
    {
      label: 'Dark Mode',
      icon: 'i-lucide-moon',
      class: 'cursor-pointer',
      type: 'checkbox' as const,
      checked: isDarkMode.value,
      onUpdateChecked(checked: boolean) {
        isDarkMode.value = checked
      },
      onSelect(e: Event) {
        e.preventDefault()
      },
    },
  ],
  [
    {
      label: 'Log out',
      icon: 'i-lucide-log-out',
      onSelect: () => logout(),
    },
  ],
])
</script>

<template>
  <UDropdownMenu :items="items" :ui="{ content: 'w-56' }">
    <UButton variant="ghost" color="neutral" class="max-w-64 justify-start px-2">
      <UChip :color="middlewareConnected ? 'success' : 'warning'" size="xl" inset>
        <UAvatar :text="initials" size="sm" />
      </UChip>

      <span class="hidden min-w-0 flex-col text-left sm:flex">
        <span class="truncate text-sm font-medium text-highlighted">{{
          userStore.getUsername
        }}</span>
        <span class="truncate text-xs text-muted">{{ userStore.getEmail }}</span>
      </span>

      <UIcon name="i-lucide-chevron-down" class="ml-1 size-4 text-muted" />
    </UButton>
  </UDropdownMenu>
</template>
