<script setup lang="ts">
import { ref } from 'vue'
import { z } from 'zod'
import { userStorageStore } from '@/stores/StorageStore'

const isOpen = ref(false)
const uploading = ref(false)
const selectedFile = ref<File | null>(null)
const fileError = ref('')
const schema = z.object({})
const state = ref({})
const storageStore = userStorageStore()

function closeModal() {
  isOpen.value = false
  resetForm()
}

function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  fileError.value = ''

  if (input.files && input.files.length > 0) {
    const file = input.files[0]
    if (!file) {
      selectedFile.value = null
      return
    }

    // Validate file size (20MB max)
    if (file.size > 2000 * 1024 * 1024) {
      fileError.value = 'File must be smaller than 2000MB'
      return
    }

    selectedFile.value = file
  } else {
    selectedFile.value = null
  }
}

function removeFile() {
  selectedFile.value = null
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + (sizes[i] ?? 'Bytes')
}

async function onSubmit() {
  if (!selectedFile.value) {
    fileError.value = 'Please select a file'
    return
  }

  try {
    uploading.value = true

    // Just add to queue and close modal
    storageStore.addToQueue(selectedFile.value)

    closeModal()
  } catch (error) {
    console.error('Upload error:', error)
  } finally {
    uploading.value = false
  }
}

function resetForm() {
  selectedFile.value = null
  fileError.value = ''
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    title="Upload file"
    :ui="{ content: 'sm:max-w-md' }"
    description="Add a file to the current folder."
  >
    <UButton
      icon="i-lucide-upload"
      label="Upload"
      color="primary"
      variant="subtle"
      @click="isOpen = true"
    />

    <template #body>
      <UForm :state="state" :schema="schema" class="space-y-4">
        <div class="space-y-2">
          <label class="block text-sm font-medium text-highlighted">File</label>
          <UInput
            type="file"
            @change="handleFileChange"
            class="w-full"
            :class="{ 'border-red-500': fileError }"
          />
          <p v-if="fileError" class="text-sm text-error">{{ fileError }}</p>
        </div>

        <div v-if="selectedFile" class="rounded-md border border-default bg-muted p-3">
          <div class="flex items-center justify-between">
            <div class="flex min-w-0 items-center gap-2">
              <UIcon name="i-lucide-file" class="size-5 text-muted" />
              <span class="truncate text-sm font-medium text-highlighted">
                {{ selectedFile.name }}
              </span>
            </div>
            <UButton
              color="neutral"
              variant="ghost"
              icon="i-lucide-x"
              size="xs"
              aria-label="Remove file"
              @click="removeFile"
            />
          </div>
          <div class="mt-1 text-xs text-muted">{{ formatFileSize(selectedFile.size) }}</div>
        </div>
      </UForm>
    </template>

    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton color="neutral" variant="ghost" @click="closeModal">Cancel</UButton>
        <UButton color="primary" :loading="uploading" :disabled="!selectedFile" @click="onSubmit">
          Upload
        </UButton>
      </div>
    </template>
  </UModal>
</template>
