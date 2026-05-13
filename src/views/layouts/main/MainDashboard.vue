<script setup lang="ts">
import TopNav from '@/views/layouts/main/TopNav.vue'
</script>

<template>
  <div class="min-h-screen bg-muted">
    <TopNav />
    <main class="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>
