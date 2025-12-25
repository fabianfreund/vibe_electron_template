<template>
  <div id="app">
    <img src="./assets/logo.svg" alt="Vibe Logo" class="logo" />
    <HelloWorld msg="Welcome to Vibe Electron Template" />
    <div class="platform-info">
      Running on: {{ platform }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import HelloWorld from './components/HelloWorld.vue'

const platform = ref((globalThis as any).electronAPI?.platform || 'unknown')
</script>

<style scoped>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  text-align: center;
  color: #2c3e50;
  margin-top: 60px;
}

.logo {
  height: 6em;
  padding: 1.5em;
  will-change: filter;
  transition: filter 300ms;
}

.logo:hover {
  filter: drop-shadow(0 0 2em #646cffaa);
}

.platform-info {
  margin-top: 2rem;
  color: #888;
  font-size: 0.9em;
}
</style>
