<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { useUserStore } from '@/stores/UserStore'
import { getCurrentPublicKey } from '@/services/AuthService'

const userStore = useUserStore()
const loading = ref(false)
const hasRegisteredKey = ref(false)
const initials = computed(() => {
  const name = userStore.getUsername || userStore.getEmail || 'User'
  return name.slice(0, 2).toUpperCase()
})

onMounted(async () => {
  await checkExistingKey()
})

async function checkExistingKey() {
  try {
    loading.value = true
    const result = await getCurrentPublicKey()
    hasRegisteredKey.value = result.success
  } catch (error) {
    console.error('Error checking existing key:', error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <UCard>
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-base font-semibold text-highlighted">User information</h3>
          <UBadge v-if="hasRegisteredKey" color="success">Certificate Registered</UBadge>
          <UBadge v-else color="warning">No Certificate Registered</UBadge>
        </div>
      </template>

      <USkeleton v-if="loading" class="h-32" />

      <div v-else class="space-y-4">
        <div class="flex items-center gap-4">
          <UAvatar :text="initials" size="xl" />
          <div class="min-w-0">
            <h4 class="truncate text-lg font-semibold text-highlighted">
              {{ userStore.getUsername }}
            </h4>
            <p class="truncate text-sm text-muted">{{ userStore.getEmail }}</p>
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>
