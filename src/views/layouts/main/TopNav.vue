<script setup lang="ts">
import ProfileDropdown from '@/views/layouts/main/ProfileDropdown.vue'
import { ref } from 'vue'
import type { NavigationMenuItem } from '@nuxt/ui'

const items = ref<NavigationMenuItem[]>([
  { label: 'My Drive', icon: 'i-lucide-folder', to: '/' },
  { label: 'Profile', icon: 'i-lucide-user', to: '/profile' },
])
</script>

<template>
  <header class="border-b border-default bg-default/95">
    <div class="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
      <RouterLink to="/" class="flex min-w-0 items-center gap-3">
        <span class="flex size-9 items-center justify-center rounded-md bg-primary text-inverted">
          <UIcon name="i-lucide-file-lock-2" class="size-5" />
        </span>
        <span class="truncate text-sm font-semibold text-highlighted">Encrypted Drive</span>
      </RouterLink>

      <UNavigationMenu :items="items" class="hidden flex-1 justify-center md:flex" />

      <div class="ml-auto flex items-center gap-2">
        <ProfileDropdown />
      </div>
    </div>
  </header>
</template>
