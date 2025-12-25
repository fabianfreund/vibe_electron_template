<template>
  <div class="hello">
    <h1>{{ msg }}</h1>
    <p>
      This is a production-ready Electron template with:
    </p>
    <ul>
      <li>Vue 3 with Composition API</li>
      <li>TypeScript for type safety</li>
      <li>Vite for fast HMR</li>
      <li>Electron for desktop integration</li>
    </ul>
    <button @click="count++">Count is: {{ count }}</button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  msg: string
}>()

const count = ref(0)
</script>

<style scoped>
.hello {
  padding: 2rem;
}

h1 {
  font-size: 2em;
  margin-bottom: 1rem;
}

ul {
  list-style: none;
  padding: 0;
  margin: 1rem 0;
}

li {
  padding: 0.5rem;
}

button {
  background-color: #42b983;
  color: white;
  border: none;
  padding: 0.6rem 1.2rem;
  font-size: 1em;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

button:hover {
  background-color: #33a06f;
}
</style>
