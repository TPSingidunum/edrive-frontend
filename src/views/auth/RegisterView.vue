<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ApiError } from '@/types/ApiError'
import { register } from '@/services/AuthService'
import { useColorMode } from '@vueuse/core'

const show = ref(false)
const router = useRouter()
const errorField = ref<string>('')
const mode = useColorMode()
const schema = z.object({
  username: z.string(),
  email: z.string().email('Must be a valid Email'),
  password: z.string().min(8, 'Must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Must enter confirmPassword'),
})
type Schema = z.output<typeof schema>
const state = reactive<Partial<Schema>>({
  username: undefined,
  email: undefined,
  password: undefined,
  confirmPassword: undefined,
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  try {
    const result = await register(event.data)

    if (!result.success) {
      errorField.value = 'Faild to create user'
      return
    }

    router.push('/login')
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      switch (error.errorCode) {
        case 1005:
          errorField.value = 'Passwords do not match'
          return
        case 1003:
          errorField.value = 'Email already exists'
          return
        case 1004:
          errorField.value = 'Username already exists'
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
    <UCard class="w-full max-w-md">
      <template #header>
        <div class="space-y-1">
          <div class="flex items-center gap-3">
            <span
              class="flex size-9 items-center justify-center rounded-md bg-primary text-inverted"
            >
              <UIcon name="i-lucide-file-lock-2" class="size-5" />
            </span>
            <h1 class="text-lg font-semibold text-highlighted">Create account</h1>
          </div>
          <p class="text-sm text-muted">Set up access to Encrypted Drive.</p>
        </div>
      </template>

      <UForm :schema="schema" :state="state" class="space-y-4 flex flex-col" @submit="onSubmit">
        <UFormField label="Username" name="username">
          <UInput v-model="state.username" class="w-full" />
        </UFormField>

        <UFormField label="Email" name="email">
          <UInput v-model="state.email" class="w-full" />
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
        <UFormField label="Confirm password" name="confirmPassword">
          <UInput
            v-model="state.confirmPassword"
            placeholder="Confirm Password"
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
          <UButton type="submit" block loading-auto>Create account</UButton>
        </div>
      </UForm>

      <template #footer>
        <p class="text-center text-sm text-muted">
          Already have an account?
          <RouterLink to="login" class="font-medium text-primary hover:underline"
            >Sign in</RouterLink
          >
        </p>
      </template>
    </UCard>
  </main>
</template>
