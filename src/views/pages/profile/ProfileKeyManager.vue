<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getCertificates, getPublicKey } from '@/services/MiddlewareService'
import { registerPublicKey } from '@/services/AuthService'
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

const certificates = ref<{ label: string; value: string }[]>([])
const loading = ref(false)
const error = ref('')
const success = ref('')

type Schema = z.output<typeof schema>
const schema = z.object({
  keyId: z.string().min(1, 'Please select a certificate'),
})

const state = ref({
  keyId: '',
})

onMounted(async () => {
  certificates.value = []
  await loadCertificates()
})

async function loadCertificates() {
  try {
    loading.value = true
    certificates.value = []
    const result = await getCertificates()
    certificates.value = result.map((certificate) => ({
      label: certificate.name,
      value: certificate.keyId,
    }))

    error.value = ''
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to load certificates'
    certificates.value = []
  } finally {
    loading.value = false
  }
}

async function onSubmit(event: FormSubmitEvent<Schema>) {
  try {
    loading.value = true
    error.value = ''
    success.value = ''

    const result = await getPublicKey(event.data.keyId)

    if (!result?.publicKey) {
      throw new Error('Public key could not be retrieved from middleware')
    }

    await registerPublicKey({
      keyId: result.keyId,
      publicKey: result.publicKey,
    })

    success.value = 'Certificate successfully registered'
  } catch (err: unknown) {
    error.value = err instanceof Error ? err.message : 'Failed to register certificate'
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
          <h3 class="text-base font-semibold text-highlighted">Certificate management</h3>
        </div>
      </template>

      <div class="space-y-4">
        <p class="text-sm text-muted">
          Register the certificate used to encrypt and decrypt files from this browser.
        </p>

        <UAlert v-if="error" color="warning" title="Error" class="mb-4">
          {{ error }}
        </UAlert>

        <UAlert v-if="success" color="success" title="Success" class="mb-4">
          {{ success }}
        </UAlert>

        <UForm :schema="schema" :state="state" @submit="onSubmit">
          <UFormField label="Certificate" name="keyId">
            <USelect
              v-model="state.keyId"
              :items="certificates"
              placeholder="Select a certificate"
              :loading="loading"
              :disabled="loading || certificates.length === 0"
              class="w-full"
            />
          </UFormField>

          <div class="mt-4 flex justify-end gap-2">
            <UButton
              type="button"
              color="neutral"
              variant="outline"
              @click="loadCertificates"
              :disabled="loading"
            >
              Refresh
            </UButton>
            <UButton
              type="submit"
              :loading="loading"
              :disabled="loading || certificates.length === 0"
            >
              Register Certificate
            </UButton>
          </div>
        </UForm>
      </div>
    </UCard>
  </div>
</template>
