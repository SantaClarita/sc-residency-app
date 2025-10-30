<script setup lang="ts">
if ('serviceWorker' in navigator) {
  // Unregister all SWs on this origin (covers multiple scopes)
  navigator.serviceWorker.getRegistrations().then(async (regs) => {
    await Promise.all(regs.map((r) => r.unregister()));
  });

  // Clear caches by name (works even without an active SW)
  if (window.caches && caches.keys) {
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))));
  }
}

import Header from './components/Header.vue';
import SearchBar from './components/SearchBar.vue';
</script>

<template>
  <Header />
  <SearchBar />
</template>
