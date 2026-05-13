<script setup lang="ts">
import { computed, ref } from 'vue'
import UploadItem from './UploadItem.vue'
import { userStorageStore } from '@/stores/StorageStore'

const storageStore = userStorageStore()
const minimized = ref(false)

const canClose = computed(() =>
  storageStore.uploads.every((u) => u.status !== 'uploading' && u.status !== 'processing'),
)

function close() {
  if (canClose.value) storageStore.clear()
}
</script>

<template>
  <UCard
    v-if="storageStore.uploads.length"
    class="fixed right-4 bottom-4 z-20 w-[min(22rem,calc(100vw-2rem))]"
    :ui="{ body: 'p-0 sm:p-0', header: 'p-3 sm:px-3', footer: 'p-0 sm:p-0' }"
  >
    <template #header>
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-upload-cloud" class="size-4 text-primary" />
          <span class="text-sm font-semibold text-highlighted">Uploads</span>
        </div>
        <div class="flex gap-1">
          <UButton
            icon="i-lucide-minus"
            size="xs"
            variant="ghost"
            color="neutral"
            aria-label="Minimize uploads"
            @click="minimized = !minimized"
          />
          <UButton
            icon="i-lucide-x"
            size="xs"
            variant="ghost"
            color="neutral"
            :disabled="!canClose"
            aria-label="Clear uploads"
            @click="close"
          />
        </div>
      </div>
    </template>
    <div v-show="!minimized" class="max-h-72 overflow-y-auto divide-y divide-default">
      <UploadItem v-for="item in storageStore.uploads" :key="item.id" :item="item" />
    </div>
  </UCard>
</template>
