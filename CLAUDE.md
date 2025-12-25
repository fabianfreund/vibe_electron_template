# CLAUDE.md - AI Development Guide

This document provides comprehensive guidance for AI assistants (like Claude) working on this Electron + Vue 3 + TypeScript template.

## Architecture Overview

This is a **multi-process desktop application** built with Electron:

```
┌─────────────────────────────────────────┐
│         Main Process (Node.js)          │
│  - Window management (window.ts)        │
│  - Auto-updates (updater.ts)            │
│  - File system access                   │
│  - Native OS integration                │
└─────────────────┬───────────────────────┘
                  │
                  │ IPC (via preload)
                  │
┌─────────────────▼───────────────────────┐
│       Renderer Process (Chromium)       │
│  - Vue 3 + TypeScript                   │
│  - User Interface                       │
│  - No direct Node.js access             │
│  - Sandboxed environment                │
└─────────────────────────────────────────┘
```

### Process Separation

- **Main Process**: Runs in Node.js, has full system access
- **Renderer Process**: Runs in Chromium, isolated from system
- **Preload Script**: Secure bridge using `contextBridge` API

## File Structure and Purpose

### Configuration Files (Root Level)

| File | Purpose |
|------|---------|
| `package.json` | Dependencies, scripts, app metadata |
| `vite.config.ts` | Build configuration for all processes |
| `tsconfig.json` | Base TypeScript configuration |
| `tsconfig.main.json` | Main process TypeScript (CommonJS, Node types) |
| `tsconfig.renderer.json` | Renderer TypeScript (ESM, DOM types) |
| `electron-builder.json5` | Packaging and distribution config |
| `.gitignore` | Version control exclusions |

### Main Process (`src/main/`)

| File | Purpose | Key Responsibilities |
|------|---------|---------------------|
| `index.ts` | Entry point | App lifecycle, event handlers, initialization |
| `window.ts` | Window management | BrowserWindow creation, security settings, dev/prod loading |
| `updater.ts` | Auto-updater | Update checks, download handling (skeleton) |

**When to modify:**
- Add system-level features (file system, OS integration)
- Implement IPC handlers
- Manage app lifecycle events
- Configure window behavior

### Preload Script (`src/preload/`)

| File | Purpose |
|------|---------|
| `index.ts` | Security bridge between main and renderer |

**CRITICAL**: This is the ONLY way renderer can access Electron APIs.

**When to modify:**
- Exposing new main process functionality to renderer
- Adding IPC channels
- Providing system information to renderer

**Security rules:**
- Always use whitelisted channels
- Never expose entire Electron modules
- Validate all inputs
- Keep API surface minimal

### Renderer Process (`src/renderer/`)

| File/Directory | Purpose |
|----------------|---------|
| `index.html` | Entry point, mounts Vue app |
| `vite-env.d.ts` | Vite environment type definitions |
| `src/main.ts` | Vue app initialization |
| `src/App.vue` | Root Vue component |
| `src/components/` | Reusable Vue components |
| `src/assets/` | Images, icons, static files |
| `src/types/` | TypeScript type definitions |
| `src/types/electron.d.ts` | Window API types for Electron |

**When to modify:**
- Building UI features
- Adding Vue components
- Client-side state management
- Styling and theming

### Resources (`resources/`)

Platform-specific app icons:
- `icon.icns` - macOS (1024x1024 → ICNS)
- `icon.ico` - Windows (256x256 → ICO)
- `icon.png` - Linux (512x512 PNG)

## Development Workflow

### Starting Development

```bash
npm run dev
```

**What happens:**
1. Vite starts dev server on `localhost:5173`
2. Main process compiles with TypeScript
3. Electron launches, loads renderer from dev server
4. DevTools auto-open
5. HMR enabled for Vue components
6. Main process auto-restarts on changes

### Making Changes

**Renderer (Vue/UI):**
- Edit files in `src/renderer/src/`
- Changes appear instantly via HMR
- No restart needed
- DevTools console shows errors

**Main Process:**
- Edit files in `src/main/`
- Electron auto-restarts
- Window reopens with changes
- Check terminal for errors

**Preload:**
- Edit `src/preload/index.ts`
- Electron restarts
- Update types in `src/renderer/src/types/electron.d.ts`

### Type Checking

```bash
npm run typecheck
```

**Always run before:**
- Committing code
- Creating pull requests
- Final testing

## Key Patterns and Conventions

### 1. IPC Communication Pattern

**Step-by-step guide for adding new IPC:**

**Step 1**: Define in preload (`src/preload/index.ts`)
```typescript
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // Existing APIs...

  // Add new API
  saveFile: (content: string) => ipcRenderer.invoke('save-file', content),
  onUpdateAvailable: (callback: Function) => {
    ipcRenderer.on('update-available', (event, info) => callback(info))
  }
})
```

**Step 2**: Handle in main (`src/main/index.ts` or relevant file)
```typescript
import { ipcMain, dialog } from 'electron'
import { writeFile } from 'fs/promises'

ipcMain.handle('save-file', async (event, content: string) => {
  try {
    const result = await dialog.showSaveDialog({
      filters: [{ name: 'Text Files', extensions: ['txt'] }]
    })

    if (!result.canceled && result.filePath) {
      await writeFile(result.filePath, content)
      return { success: true, path: result.filePath }
    }

    return { success: false, error: 'Canceled' }
  } catch (error) {
    return { success: false, error: error.message }
  }
})
```

**Step 3**: Type definition (`src/renderer/src/types/electron.d.ts`)
```typescript
export interface ElectronAPI {
  platform: string
  send: (channel: string, data: any) => void
  receive: (channel: string, func: Function) => void

  // Add new types
  saveFile: (content: string) => Promise<{ success: boolean; path?: string; error?: string }>
  onUpdateAvailable: (callback: (info: any) => void) => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
```

**Step 4**: Use in renderer (Vue component)
```vue
<script setup lang="ts">
import { ref } from 'vue'

const status = ref('')

const handleSave = async () => {
  const result = await window.electronAPI.saveFile('Hello World')
  if (result.success) {
    status.value = `Saved to ${result.path}`
  } else {
    status.value = `Error: ${result.error}`
  }
}
</script>

<template>
  <button @click="handleSave">Save File</button>
  <p>{{ status }}</p>
</template>
```

### 2. Security Best Practices

**ALWAYS:**
- ✅ Keep `contextIsolation: true`
- ✅ Keep `nodeIntegration: false`
- ✅ Whitelist IPC channels in preload
- ✅ Validate all IPC inputs in main process
- ✅ Use `shell.openExternal()` for external links
- ✅ Sanitize user input before file operations
- ✅ Use `invoke/handle` for request-response patterns
- ✅ Use `send/on` only for one-way notifications

**NEVER:**
- ❌ Expose entire `ipcRenderer` to renderer
- ❌ Disable context isolation
- ❌ Trust user input without validation
- ❌ Use `eval()` or similar with IPC data
- ❌ Allow arbitrary file system access
- ❌ Load external content without sandboxing

### 3. Vue Component Organization

**Directory structure:**
```
src/renderer/src/components/
├── common/           # Shared UI (buttons, inputs, modals)
├── features/         # Feature-specific components
└── layout/           # Layout components (header, sidebar, footer)
```

**Component template:**
```vue
<template>
  <div class="my-component">
    <h2>{{ title }}</h2>
    <button @click="handleClick">{{ buttonText }}</button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'

// Props with types
interface Props {
  title: string
  count?: number
}

const props = withDefaults(defineProps<Props>(), {
  count: 0
})

// Emits with types
const emit = defineEmits<{
  update: [value: number]
  delete: []
}>()

// Reactive state
const localCount = ref(props.count)

// Computed
const buttonText = computed(() => `Clicked ${localCount.value} times`)

// Methods
const handleClick = () => {
  localCount.value++
  emit('update', localCount.value)
}
</script>

<style scoped>
.my-component {
  padding: 1rem;
}
</style>
```

### 4. State Management

**Simple apps**: Use `ref()` and `reactive()` with provide/inject

**Complex apps**: Add Pinia
```bash
npm install pinia
```

**Store example** (`src/renderer/src/stores/app.ts`):
```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAppStore = defineStore('app', () => {
  const count = ref(0)
  const doubleCount = computed(() => count.value * 2)

  function increment() {
    count.value++
  }

  return { count, doubleCount, increment }
})
```

### 5. Routing

**Add Vue Router if needed:**
```bash
npm install vue-router@4
```

**IMPORTANT**: Use hash mode for Electron:
```typescript
import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/settings', component: Settings }
  ]
})
```

**Why hash mode?** File protocol limitations in Electron.

### 6. Asset Handling

**Static assets** (`src/renderer/public/`):
- Access with `/file.png`
- Not processed by Vite
- Use for large files, favicons

**Imported assets** (`src/renderer/src/assets/`):
```vue
<script setup lang="ts">
import logo from './assets/logo.svg'
</script>

<template>
  <img :src="logo" alt="Logo" />
</template>
```

**Benefits**: Hashed filenames, optimized, imported types

## Build and Packaging

### Development Build

```bash
npm run build:dir
```

- Faster, no installers
- Output in `dist/`
- Good for testing

### Production Build

```bash
npm run build
```

**Process:**
1. TypeScript type checking
2. Vite builds renderer (minified, optimized)
3. Main process compilation
4. Preload script compilation
5. electron-builder packages app
6. Creates installers in `release/{version}/`

### Cross-Platform Builds

```bash
npm run build:mac    # macOS: DMG + ZIP
npm run build:win    # Windows: NSIS + Portable
npm run build:linux  # Linux: AppImage + DEB
```

**Limitations:**
- macOS apps: Build on macOS only
- Windows apps: Can build on macOS/Linux with Wine
- Linux apps: Can build anywhere

**Icon requirements:**
- macOS: `.icns` (1024x1024)
- Windows: `.ico` (256x256)
- Linux: `.png` (512x512)

## Common Tasks for AI Assistants

### Task: Add New Feature with System Access

**Example**: Add "Open File Dialog" feature

1. **Determine process**: Needs system access → Main process
2. **Add IPC handler** in `src/main/index.ts`:
```typescript
import { ipcMain, dialog } from 'electron'

ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Text Files', extensions: ['txt', 'md'] }]
  })

  if (!result.canceled) {
    const fs = await import('fs/promises')
    const content = await fs.readFile(result.filePaths[0], 'utf-8')
    return { success: true, content, path: result.filePaths[0] }
  }

  return { success: false }
})
```

3. **Expose via preload** (`src/preload/index.ts`):
```typescript
contextBridge.exposeInMainWorld('electronAPI', {
  // ...existing
  openFile: () => ipcRenderer.invoke('open-file')
})
```

4. **Add types** (`src/renderer/src/types/electron.d.ts`):
```typescript
export interface ElectronAPI {
  // ...existing
  openFile: () => Promise<{ success: boolean; content?: string; path?: string }>
}
```

5. **Use in Vue component**:
```vue
<script setup lang="ts">
import { ref } from 'vue'

const fileContent = ref('')

const openFile = async () => {
  const result = await window.electronAPI.openFile()
  if (result.success) {
    fileContent.value = result.content
  }
}
</script>

<template>
  <button @click="openFile">Open File</button>
  <pre>{{ fileContent }}</pre>
</template>
```

### Task: Add UI Component

**Example**: Add a settings panel

1. **Create component** (`src/renderer/src/components/SettingsPanel.vue`):
```vue
<template>
  <div class="settings-panel">
    <h2>Settings</h2>
    <div class="setting-item">
      <label>
        <input type="checkbox" v-model="darkMode" @change="handleThemeChange" />
        Dark Mode
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const darkMode = ref(false)

const handleThemeChange = () => {
  document.body.classList.toggle('dark', darkMode.value)
}
</script>

<style scoped>
.settings-panel {
  padding: 2rem;
  max-width: 600px;
  margin: 0 auto;
}

.setting-item {
  padding: 1rem 0;
  border-bottom: 1px solid #eee;
}
</style>
```

2. **Import in App.vue**:
```vue
<script setup lang="ts">
import SettingsPanel from './components/SettingsPanel.vue'
</script>

<template>
  <SettingsPanel />
</template>
```

### Task: Add Native Module

1. **Install module**:
```bash
npm install better-sqlite3
```

2. **Use in main process only** (`src/main/database.ts`):
```typescript
import Database from 'better-sqlite3'

const db = new Database('app.db')

export function getUsers() {
  return db.prepare('SELECT * FROM users').all()
}
```

3. **Add to externals** if needed (`vite.config.ts`):
```typescript
rollupOptions: {
  external: ['electron', 'better-sqlite3']
}
```

4. **Expose via IPC**:
```typescript
ipcMain.handle('get-users', async () => {
  return getUsers()
})
```

## Debugging Guide

### Renderer Issues

**Tools:**
- DevTools (auto-open in dev mode)
- Console tab: JavaScript errors
- Network tab: Resource loading
- Vue DevTools: Component state

**Common issues:**
- `window.electronAPI is undefined` → Preload script not loading
- `Cannot read property of undefined` → Check component props
- `Module not found` → Check import paths

### Main Process Issues

**Tools:**
- Terminal output (where `npm run dev` runs)
- Console.log statements
- Node.js debugger

**Common issues:**
- `Cannot find module` → Check dependencies installed
- `IpcMain handler not found` → Verify handler registered
- App crashes on startup → Check main process syntax errors

### IPC Communication Issues

**Checklist:**
1. ✅ Channel name matches in preload and main
2. ✅ Channel whitelisted in preload
3. ✅ Types defined in `electron.d.ts`
4. ✅ Handler uses `ipcMain.handle` for invoke
5. ✅ Handler uses `ipcMain.on` for send

**Debug IPC:**
```typescript
// In preload
contextBridge.exposeInMainWorld('electronAPI', {
  test: () => {
    console.log('Preload: test called')
    return ipcRenderer.invoke('test-channel')
  }
})

// In main
ipcMain.handle('test-channel', () => {
  console.log('Main: test-channel received')
  return 'success'
})
```

### Build Issues

**Type errors:**
```bash
npm run typecheck
```
- Fix TypeScript errors before building
- Check `tsconfig.*.json` for configuration

**Build failures:**
- Verify all dependencies installed: `npm install`
- Check `vite.config.ts` for syntax errors
- Ensure externals configured correctly

**Packaging errors:**
- Check `electron-builder.json5` syntax
- Verify icon files exist in `resources/`
- Check file paths are relative

## Code Review Checklist

Before marking task complete:

- [ ] TypeScript has no errors (`npm run typecheck`)
- [ ] Code follows existing patterns
- [ ] IPC channels properly whitelisted
- [ ] Security: Context isolation enabled
- [ ] Files in correct directories
- [ ] Types defined for new APIs
- [ ] Comments added for complex logic
- [ ] No `console.log` in production code (use proper logging)
- [ ] Error handling implemented
- [ ] User feedback for async operations

## Performance Optimization

### Renderer Performance

**Large lists:**
- Use virtual scrolling: `vue-virtual-scroller`
- Implement pagination
- Lazy load components

**Heavy computations:**
- Move to main process via IPC
- Use Web Workers for client-side processing

**Images:**
- Lazy load with `v-lazy`
- Optimize sizes before bundling
- Use appropriate formats (WebP, SVG)

**Bundle size:**
- Check with `npm run build`
- Code split with dynamic imports
- Tree-shake unused dependencies

### Main Process Performance

**Avoid blocking:**
- Use async operations
- Don't block on IPC handlers
- Delegate heavy work to worker threads

**Memory management:**
- Close database connections
- Clear intervals/timeouts
- Remove event listeners

## Testing Strategy

### Recommended Setup

**Unit tests**: Vitest for Vue components
```bash
npm install -D vitest @vue/test-utils
```

**E2E tests**: Playwright for Electron
```bash
npm install -D @playwright/test
```

**Type tests**: Already covered by TypeScript

### Testing IPC

**Mock preload in tests:**
```typescript
window.electronAPI = {
  platform: 'darwin',
  send: vi.fn(),
  receive: vi.fn()
}
```

## Platform-Specific Code

```typescript
// In main process
import { platform } from 'os'

if (platform() === 'darwin') {
  // macOS specific
  app.dock.setIcon(icon)
} else if (platform() === 'win32') {
  // Windows specific
  app.setAppUserModelId('com.vibe.template')
} else {
  // Linux specific
}

// Or use process.platform
if (process.platform === 'darwin') {
  // macOS
}
```

## Auto-Update Implementation

**Current state**: Skeleton in `src/main/updater.ts`

**To implement:**

1. **Configure publish provider** (`electron-builder.json5`):
```json5
publish: {
  provider: 'github',
  owner: 'your-username',
  repo: 'your-repo'
}
```

2. **Implement UI in updater** (`src/main/updater.ts`):
```typescript
autoUpdater.on('update-available', (info) => {
  mainWindow.webContents.send('update-available', info)
})
```

3. **Add IPC listener in preload**:
```typescript
onUpdateAvailable: (callback) => {
  ipcRenderer.on('update-available', (event, info) => callback(info))
}
```

4. **Show UI in renderer**:
```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'

const updateInfo = ref(null)

onMounted(() => {
  window.electronAPI.onUpdateAvailable((info) => {
    updateInfo.value = info
  })
})
</script>

<template>
  <div v-if="updateInfo" class="update-banner">
    Update available: {{ updateInfo.version }}
  </div>
</template>
```

## Environment Variables

**Renderer process:**
```typescript
// .env file
VITE_API_URL=https://api.example.com

// In renderer
const apiUrl = import.meta.env.VITE_API_URL
```

**Main process:**
```typescript
// Use process.env directly
const isDev = process.env.NODE_ENV === 'development'
```

**Note**: Only `VITE_` prefixed vars are exposed to renderer.

## How AI Should Approach Coding

### Before Making Changes

1. **Understand the request**: Which process? UI or system level?
2. **Check existing patterns**: Look at similar features first
3. **Plan the IPC flow**: Main ↔ Preload ↔ Renderer
4. **Consider security**: Does this expose system access?

### During Implementation

1. **Follow separation**: Don't mix main and renderer code
2. **Type everything**: No `any` types unless necessary
3. **Test incrementally**: Use `npm run dev` frequently
4. **Follow conventions**: Match existing code style

### After Completion

1. **Type check**: `npm run typecheck`
2. **Test**: Verify functionality in dev mode
3. **Review**: Check security and performance
4. **Document**: Add comments for complex logic

### Questions to Ask User

- "Does this feature need file system or native OS access?" → Main process
- "Should this data persist between sessions?" → Consider electron-store
- "Does this need to work offline?" → Design accordingly
- "Which platforms should this support?" → May affect implementation

## Resources

- [Electron IPC Tutorial](https://www.electronjs.org/docs/latest/tutorial/ipc)
- [Vue 3 Composition API](https://vuejs.org/guide/extras/composition-api-faq.html)
- [Vite Plugin Electron](https://github.com/electron-vite/vite-plugin-electron)
- [Electron Builder](https://www.electron.build/)
- [Electron Security](https://www.electronjs.org/docs/latest/tutorial/security)

## Template Philosophy

**Priorities:**
1. **Security**: Context isolation, whitelisted IPC
2. **Clarity**: Obvious over clever
3. **Maintainability**: Easy to understand and modify
4. **Minimalism**: Include only essentials
5. **Extensibility**: Easy to add features

**Remember**: This template prioritizes being a clean starting point. When in doubt, choose the explicit, obvious solution over abstractions.

---

**When working on this template, always prioritize security, type safety, and code clarity over clever abstractions.**
