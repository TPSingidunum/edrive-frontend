<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { reactive, ref } from 'vue'
import { getJwtClaims, login } from '@/services/AuthService'
import { useRouter } from 'vue-router'
import { ApiError } from '@/types/ApiError'
import { useUserStore } from '@/stores/UserStore'
import { useColorMode } from '@vueuse/core'

const show = ref(false)
const router = useRouter()
const errorField = ref<string>('')
const userStore = useUserStore()
const mode = useColorMode()
const schema = z.object({
  username: z.string(),
  password: z.string().min(8, 'Must be at least 8 characters'),
})
type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({
  username: undefined,
  password: undefined,
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  try {
    const result = await login(event.data)

    localStorage.setItem(`access_token`, result.accessToken)
    localStorage.setItem(`refresh_token`, result.refreshToken)
    const claims = getJwtClaims(result.accessToken)

    if (claims != undefined) {
      userStore.setUser({
        username: claims.sub,
        email: claims.email,
        role: claims.role,
      })
    }

    router.push('/')
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      switch (error.errorCode) {
        case 1005:
          errorField.value = 'Wrong password'
          return
        case 1002:
          errorField.value = 'Username does not exist'
          return
        default:
          console.log('Error Code: ' + error.errorCode)
          return
      }
    }
    console.log('Error: ' + JSON.stringify(error, null, 2))
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-muted px-4 py-10">
    <div class="absolute top-4 right-4">
      <UButton
        :icon="mode === 'dark' ? 'i-lucide-moon' : 'i-lucide-sun'"
        color="neutral"
        variant="ghost"
        aria-label="Toggle color mode"
        @click="mode = mode === 'dark' ? 'light' : 'dark'"
      />
    </div>
    <UCard class="w-full max-w-sm">
      <template #header>
        <div class="space-y-1">
          <div class="flex items-center gap-3">
            <span
              class="flex size-9 items-center justify-center rounded-md bg-primary text-inverted"
            >
              <UIcon name="i-lucide-file-lock-2" class="size-5" />
            </span>
            <h1 class="text-lg font-semibold text-highlighted">Sign in</h1>
          </div>
          <p class="text-sm text-muted">Access your encrypted workspace.</p>
        </div>
      </template>

      <UForm :schema="schema" :state="state" class="space-y-4 flex flex-col" @submit="onSubmit">
        <UFormField label="Username" name="username">
          <UInput v-model="state.username" class="w-full" />
        </UFormField>

        <UFormField label="Password" name="password">
          <UInput
            v-model="state.password"
            placeholder="Password"
            :type="show ? 'text' : 'password'"
            :ui="{ trailing: 'pe-1' }"
            class="w-full"
          >
            <template #trailing>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                :icon="show ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                :aria-label="show ? 'Hide password' : 'Show password'"
                :aria-pressed="show"
                aria-controls="password"
                @click="show = !show"
              />
            </template>
          </UInput>
        </UFormField>
        <UAlert v-if="errorField" color="error" variant="subtle" :title="errorField" />

        <div>
          <UButton type="submit" block loading-auto>Sign in</UButton>
        </div>
      </UForm>

      <template #footer>
        <p class="text-center text-sm text-muted">
          Don't have an account?
          <RouterLink to="register" class="font-medium text-primary hover:underline"
            >Register</RouterLink
          >
        </p>
      </template>
    </UCard>
  </main>
</template>
