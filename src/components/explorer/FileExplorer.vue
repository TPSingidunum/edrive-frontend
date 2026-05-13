<script setup lang="ts">
import { computed, ref, onMounted, watch } from 'vue'
import type { TableColumn, DropdownMenuItem } from '@nuxt/ui'
import { getWorkspaces, getWorkspaceChildren, getFolderChildren } from '@/services/StorageService'
import type { Workspace } from '@/types/Workspace'
import type { Children } from '@/types/Children'
import { userStorageStore } from '@/stores/StorageStore'
import type { StorageRow } from '@/types/StorageRow'
import { DecryptDownloadError, downloadDecrypted } from '@/services/MiddlewareService'
import { useToast } from '@nuxt/ui/composables'

const view = ref<'grid' | 'list'>('list')
const workspaces = ref<Workspace[]>([])
const dropdownWorkspaces = ref<{ label: string; value: number }[]>([])
const selectedWorkspace = ref<{ label: string; value: number }>()
const rows = ref<StorageRow[]>([])
const storageStore = userStorageStore()
const toast = useToast()
const loading = ref(false)

const columns = ref<TableColumn<StorageRow>[]>([
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'type', header: 'Type' },
  { accessorKey: 'updatedAt', header: 'Modified' },
  { id: 'actions', header: '' },
])

const folderCount = computed(() => rows.value.filter((row) => row.type === 'Folder').length)
const fileCount = computed(() => rows.value.filter((row) => row.type === 'File').length)
const isInWorkspaceRoot = computed(() => storageStore.getCurrentFolder === 0)

function formatDate(value?: Date | string) {
  return value ? new Date(value).toLocaleString() : '-'
}

function setRows(children: Children) {
  const folderRows = children.folders.map((folder) => ({
    id: folder.folderId,
    name: folder.name,
    type: 'Folder' as const,
    size: '-',
    parentId: folder.parentId ?? 0,
    createdAt: formatDate(folder.createAt),
    updatedAt: formatDate(folder.updateAt),
  }))

  const fileRows = children.files.map((file) => ({
    id: file.fileId,
    name: file.name,
    type: 'File' as const,
    size: '-',
    parentId: file.parentId ?? 0,
    createdAt: formatDate(file.createAt),
    updatedAt: formatDate(file.updateAt),
  }))

  rows.value = [...folderRows, ...fileRows]
}

onMounted(async () => {
  await fetchWorkspaces()
})

async function fetchWorkspaces() {
  loading.value = true
  try {
    const result = await getWorkspaces()
    workspaces.value = result
    dropdownWorkspaces.value = result.map((workspace) => ({
      label: workspace.name,
      value: workspace.workspaceId,
    }))

    const firstWorkspace = dropdownWorkspaces.value[0]
    if (!firstWorkspace) {
      rows.value = []
      return
    }

    selectedWorkspace.value = firstWorkspace
    storageStore.setCurrentWorkspace(firstWorkspace.value)

    await fetchWorkspaceChildren(firstWorkspace.value)
  } catch (error) {
    console.error('Failed to fetch workspaces:', error)
  } finally {
    loading.value = false
  }
}

async function fetchWorkspaceChildren(workspaceId: number) {
  loading.value = true
  try {
    const result = await getWorkspaceChildren(workspaceId)
    storageStore.setCurrentFolder(0)
    storageStore.setPrevFolder(0)
    setRows(result)
  } catch (error) {
    console.error('Failed to fetch workspace children:', error)
  } finally {
    loading.value = false
  }
}

async function fetchFolderChildren(folderId: number, parentId: number | null = null) {
  loading.value = true
  try {
    const result = await getFolderChildren(folderId)
    storageStore.setCurrentFolder(folderId)
    storageStore.setPrevFolder(parentId == null ? 0 : parentId)

    result.folders.unshift({ folderId: storageStore.getPreviousFolder!, name: '..', parentId: 0 })
    setRows(result)
  } catch (error) {
    console.error('Failed to fetch folder children:', error)
  } finally {
    loading.value = false
  }
}

async function refresh() {
  if (storageStore.getCurrentFolder === 0) {
    if (selectedWorkspace.value) {
      await fetchWorkspaceChildren(selectedWorkspace.value.value)
    }
  } else {
    await fetchFolderChildren(storageStore.getCurrentFolder!)
  }
}

async function openFolder(folderId: number, parentId: number | null = null) {
  try {
    if (folderId === 0) {
      if (selectedWorkspace.value) {
        await fetchWorkspaceChildren(selectedWorkspace.value.value)
      }
    } else {
      await fetchFolderChildren(folderId, parentId)
    }
  } catch (error) {
    console.error('Failed to fetch workspace children:', error)
  }
}

function viewFile(fileId: number, fileName: string) {
  console.log(`Viewing file: ${fileName} (ID: ${fileId})`)
}

function showDownloadError(error: DecryptDownloadError) {
  toast.add({
    title: 'Download failed',
    description: error.correlationId
      ? `${error.message} Reference: ${error.correlationId}`
      : error.message,
    color: error.status === 401 ? 'warning' : 'error',
    icon: 'i-lucide-alert-circle',
  })
}

async function downloadFile(item: StorageRow) {
  try {
    await downloadDecrypted(item.id)
  } catch (error: unknown) {
    if (error instanceof DecryptDownloadError) {
      showDownloadError(error)
      return
    }

    toast.add({
      title: 'Download failed',
      description: 'The decrypted file could not be downloaded.',
      color: 'error',
      icon: 'i-lucide-alert-circle',
    })
  }
}

function getActions(item: StorageRow): DropdownMenuItem[] {
  return [
    {
      label: item.type === 'Folder' ? 'Open' : 'View',
      icon: item.type === 'Folder' ? 'i-lucide-folder-open' : 'i-lucide-eye',
      onSelect: () => {
        if (item.type === 'Folder') {
          openFolder(item.id, item.parentId)
        } else {
          viewFile(item.id, item.name)
        }
      },
    },
    {
      label: 'Download',
      icon: 'i-lucide-download',
      disabled: item.type === 'Folder',
      onSelect: () => downloadFile(item),
    },
    { type: 'separator' },
    { label: 'Rename', icon: 'i-lucide-edit' },
    { label: 'Delete', icon: 'i-lucide-trash', color: 'error' },
  ]
}

watch(selectedWorkspace, (workspace) => {
  if (!workspace) return

  storageStore.setCurrentWorkspace(workspace.value)
  fetchWorkspaceChildren(workspace.value)
})

watch(
  () => storageStore.completedUploadCounter,
  async () => {
    await refresh()
  },
)
</script>

<template>
  <section class="space-y-4">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-highlighted">My Drive</h1>
        <p class="mt-1 text-sm text-muted">
          {{ selectedWorkspace?.label || 'No workspace selected' }} · {{ folderCount }} folders ·
          {{ fileCount }} files
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <CreateFolderModal @created="refresh" />
        <FileUploadModal />
        <UButton icon="i-lucide-refresh-cw" variant="outline" color="neutral" @click="refresh">
          Refresh
        </UButton>
      </div>
    </div>

    <UCard :ui="{ body: 'p-0 sm:p-0' }">
      <template #header>
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div class="flex flex-wrap items-center gap-2">
            <USelectMenu
              v-model="selectedWorkspace"
              :items="dropdownWorkspaces"
              placeholder="Select workspace"
              class="w-64"
            />
            <UButton
              v-if="!isInWorkspaceRoot"
              icon="i-lucide-arrow-left"
              variant="subtle"
              color="neutral"
              @click="openFolder(storageStore.getPreviousFolder || 0)"
            >
              Back
            </UButton>
          </div>

          <div class="flex rounded-md border border-default p-0.5">
            <UButton
              icon="i-lucide-list"
              size="sm"
              :variant="view === 'list' ? 'solid' : 'ghost'"
              :color="view === 'list' ? 'primary' : 'neutral'"
              @click="view = 'list'"
            />
            <UButton
              icon="i-lucide-layout-grid"
              size="sm"
              :variant="view === 'grid' ? 'solid' : 'ghost'"
              :color="view === 'grid' ? 'primary' : 'neutral'"
              @click="view = 'grid'"
            />
          </div>
        </div>
      </template>

      <UTable
        v-if="view === 'list'"
        :columns="columns"
        :data="rows"
        :loading="loading"
        :ui="{ tr: 'hover:bg-elevated/50' }"
      >
        <template #name-cell="{ row }">
          <div
            :class="[
              'flex items-center gap-2 select-none',
              row.original.type === 'Folder' ? 'cursor-pointer' : '',
            ]"
            @click="
              row.original.type === 'Folder'
                ? openFolder(row.original.id, row.original.parentId)
                : viewFile(row.original.id, row.original.name)
            "
          >
            <UIcon
              :name="row.original.type === 'Folder' ? 'i-lucide-folder' : 'i-lucide-file'"
              :class="['size-5', row.original.type === 'Folder' ? 'text-primary' : 'text-muted']"
            />
            <span class="font-medium text-highlighted">{{ row.original.name }}</span>
          </div>
        </template>
        <template #actions-cell="{ row }">
          <UDropdownMenu :items="getActions(row.original)">
            <UButton
              icon="i-lucide-ellipsis-vertical"
              variant="ghost"
              color="neutral"
              size="sm"
              aria-label="Actions"
            />
          </UDropdownMenu>
        </template>
      </UTable>

      <div
        v-else-if="rows.length"
        class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        <button
          v-for="row in rows"
          :key="`${row.type}-${row.id}`"
          class="group rounded-md border border-default bg-default p-4 text-left transition-colors hover:border-primary hover:bg-elevated"
          @click="
            row.type === 'Folder' ? openFolder(row.id, row.parentId) : viewFile(row.id, row.name)
          "
        >
          <div class="flex items-start justify-between gap-3">
            <UIcon
              :name="row.type === 'Folder' ? 'i-lucide-folder' : 'i-lucide-file'"
              :class="['size-8', row.type === 'Folder' ? 'text-primary' : 'text-muted']"
            />
            <UDropdownMenu :items="getActions(row)">
              <UButton
                icon="i-lucide-ellipsis-vertical"
                variant="ghost"
                color="neutral"
                size="xs"
                aria-label="Actions"
                @click.stop
              />
            </UDropdownMenu>
          </div>
          <p class="mt-3 truncate text-sm font-medium text-highlighted">{{ row.name }}</p>
          <p class="mt-1 text-xs text-muted">{{ row.type }} · {{ row.updatedAt }}</p>
        </button>
      </div>

      <div v-else class="flex flex-col items-center justify-center px-6 py-16 text-center">
        <UIcon name="i-lucide-folder-open" class="size-10 text-muted" />
        <h2 class="mt-3 text-sm font-semibold text-highlighted">This folder is empty</h2>
        <p class="mt-1 max-w-sm text-sm text-muted">
          Create a folder or upload a file to start organizing this workspace.
        </p>
      </div>
    </UCard>

    <UploadQueue />
  </section>
</template>
