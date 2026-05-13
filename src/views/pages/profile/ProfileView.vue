<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToast } from '@nuxt/ui/composables'
import ProfileUserInfo from './ProfileUserInfo.vue'
import ProfileKeyManager from './ProfileKeyManager.vue'
import { checkMiddlewareStatus } from '@/services/MiddlewareService'
import MainDashboard from '@/views/layouts/main/MainDashboard.vue'

const middlewareConnected = ref(false)
const toast = useToast()

onMounted(async () => {
  await checkMiddleware()
})

async function checkMiddleware() {
  middlewareConnected.value = await checkMiddlewareStatus()

  if (!middlewareConnected.value) {
    toast.add({
      title: 'Middleware Not Connected',
      description: 'Certificate management features will be unavailable.',
      color: 'warning',
      icon: 'i-lucide-alert-triangle',
    })
  }
}
</script>

<template>
  <MainDashboard>
    <section class="space-y-4">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 class="text-2xl font-semibold text-highlighted">Profile</h1>
          <p class="mt-1 text-sm text-muted">Account details and certificate setup.</p>
        </div>
        <UButton
          v-if="!middlewareConnected"
          color="warning"
          variant="subtle"
          icon="i-lucide-refresh-cw"
          @click="checkMiddleware"
        >
          Retry middleware
        </UButton>
      </div>

      <UTabs
        :items="[
          {
            label: 'User Information',
            slot: 'userInfo',
            icon: 'i-lucide-user',
          },
          {
            label: 'Certificate Management',
            slot: 'keyManager',
            icon: 'i-lucide-key',
            disabled: !middlewareConnected,
          },
        ]"
      >
        <template #userInfo>
          <ProfileUserInfo />
        </template>

        <template #keyManager>
          <ProfileKeyManager />
        </template>
      </UTabs>
    </section>
  </MainDashboard>
</template>
