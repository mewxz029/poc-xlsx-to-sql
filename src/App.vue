<script setup lang="ts">
import { useRoute } from 'vue-router'
import { computed } from 'vue'

const route = useRoute()

const pageTitle = computed(() => {
  return route.name === 'search'
    ? 'Excel Serial Code Search'
    : 'Excel Serial Code Importer'
})

const pageSubtitle = computed(() => {
  return route.name === 'search'
    ? 'Search and view serial codes in the database'
    : 'Import serial codes from Excel files directly into the database'
})
</script>

<template>
  <div class="app">
    <nav class="nav">
      <router-link to="/" class="nav-link">Upload</router-link>
      <router-link to="/search" class="nav-link">Search</router-link>
    </nav>

    <h1>{{ pageTitle }}</h1>
    <p class="subtitle">{{ pageSubtitle }}</p>

    <router-view />
  </div>
</template>

<style scoped>
.app {
  max-width: 1200px;
  margin: 0 auto;
}

.nav {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-bottom: 2rem;
  padding: 1rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 12px;
}

.nav-link {
  padding: 0.75rem 1.5rem;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.87);
  background: rgba(255, 255, 255, 0.05);
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.nav-link:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: #646cff;
}

.nav-link.router-link-active {
  background: #646cff;
  color: white;
}

h1 {
  font-size: 2.5em;
  font-weight: 700;
  margin-bottom: 0.5rem;
  text-align: center;
  background: linear-gradient(45deg, #646cff, #42b883);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  text-align: center;
  margin-bottom: 3rem;
  opacity: 0.8;
}

@media (prefers-color-scheme: light) {
  .nav {
    background: rgba(0, 0, 0, 0.03);
  }

  .nav-link {
    color: #213547;
    background: rgba(0, 0, 0, 0.03);
  }

  .nav-link:hover {
    background: rgba(0, 0, 0, 0.08);
  }

  .nav-link.router-link-active {
    background: #646cff;
    color: white;
  }
}
</style>
