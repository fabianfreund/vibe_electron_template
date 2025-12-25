# Vibe Electron Template

A modern, production-ready Electron template with Vue 3, TypeScript, and Vite for rapid desktop app development.

## Features

- **Electron 28+** - Latest stable Electron framework
- **Vue 3** - Composition API with TypeScript support
- **Vite** - Lightning-fast HMR and optimized builds
- **TypeScript** - Full type safety across main and renderer processes
- **Hot Reload** - Instant updates during development
- **Auto-Updater** - Built-in update mechanism (skeleton ready to configure)
- **Cross-Platform** - Build for macOS, Windows, and Linux
- **Security First** - Context isolation, no node integration in renderer

## Prerequisites

- Node.js 18+
- npm, pnpm, or yarn
- Git

## Quick Start

### Installation

```bash
# Clone or use this template
git clone <your-repo-url>
cd vibe_electron_template

# Install dependencies
npm install
```

### Development

```bash
# Start development server with hot reload
npm run dev
```

This will:
- Start Vite dev server on `localhost:5173`
- Launch Electron with DevTools open
- Enable hot module replacement for Vue components
- Auto-restart main process on changes

### Building

```bash
# Type check
npm run typecheck

# Build for current platform
npm run build

# Build for specific platforms
npm run build:mac      # macOS (dmg, zip)
npm run build:win      # Windows (nsis, portable)
npm run build:linux    # Linux (AppImage, deb)

# Build without packaging (faster for testing)
npm run build:dir
```

Build outputs are located in `release/{version}/` directory.

## Project Structure

```
vibe_electron_template/
├── src/
│   ├── main/              # Main process (Node.js/Electron)
│   │   ├── index.ts       # Entry point
│   │   ├── window.ts      # Window management
│   │   └── updater.ts     # Auto-updater logic
│   ├── preload/           # Preload scripts (IPC bridge)
│   │   └── index.ts       # Context bridge API
│   └── renderer/          # Renderer process (Vue 3)
│       ├── index.html     # HTML entry
│       └── src/
│           ├── main.ts    # Vue initialization
│           ├── App.vue    # Root component
│           ├── components/
│           ├── assets/
│           └── types/
├── resources/             # App icons and assets
├── dist/                  # Build output
├── release/               # Packaged applications
├── vite.config.ts         # Vite configuration
├── electron-builder.json5 # Build configuration
├── README.md              # This file
└── CLAUDE.md              # AI development guide
```

## Extending the Template

### Adding IPC Communication

**1. Define channel in preload** (`src/preload/index.ts`):
```typescript
contextBridge.exposeInMainWorld('electronAPI', {
  myCustomAPI: () => ipcRenderer.invoke('my-channel')
})
```

**2. Handle in main process** (`src/main/index.ts`):
```typescript
import { ipcMain } from 'electron'

ipcMain.handle('my-channel', async () => {
  return 'response'
})
```

**3. Add type definition** (`src/renderer/src/types/electron.d.ts`):
```typescript
export interface ElectronAPI {
  myCustomAPI: () => Promise<string>
}
```

**4. Use in renderer** (Vue component):
```typescript
const result = await window.electronAPI.myCustomAPI()
```

### Adding Vue Router

```bash
npm install vue-router@4
```

Create `src/renderer/src/router/index.ts` and configure routes. Use hash mode for Electron:

```typescript
import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [...]
})
```

### Adding State Management (Pinia)

```bash
npm install pinia
```

Configure in `src/renderer/src/main.ts`:

```typescript
import { createPinia } from 'pinia'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

### Configuring Auto-Updates

Edit `electron-builder.json5` to point to your update server:

```json5
publish: {
  provider: 'github',  // or 's3', 'generic', etc.
  owner: 'your-username',
  repo: 'your-repo'
}
```

Implement UI notifications in `src/main/updater.ts` for update events.

### Adding Native Node Modules

1. Install the module: `npm install [module]`
2. Use only in main process (not renderer)
3. Add to `vite.config.ts` external list if needed
4. Expose functionality via IPC if renderer needs access

## Development Tips

- **DevTools**: Automatically open in development mode
- **Hot Reload**: Changes to renderer code reload instantly
- **Main Process**: Restarts automatically on changes to `src/main/`
- **Type Safety**: Run `npm run typecheck` before committing
- **Security**: Context isolation is enabled, don't disable it

## Troubleshooting

### Build fails on macOS
- Ensure Xcode Command Line Tools are installed: `xcode-select --install`
- Check code signing settings in `electron-builder.json5`

### Windows build requires admin
- Use `portable` target instead of `nsis` for development builds

### Linux missing dependencies
Install required libraries:
```bash
sudo apt-get install libgtk-3-0 libnotify4 libnss3 libxss1 libxtst6 xdg-utils
```

### Type errors in Vue files
- Make sure Volar extension is installed in VS Code
- Restart TypeScript server: `CMD/CTRL + Shift + P` → "TypeScript: Restart TS Server"

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Type check, build, and package for current platform |
| `npm run build:dir` | Build without creating installers (faster) |
| `npm run build:mac` | Build macOS installers (DMG, ZIP) |
| `npm run build:win` | Build Windows installers (NSIS, Portable) |
| `npm run build:linux` | Build Linux installers (AppImage, DEB) |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run preview` | Preview production build |

## Architecture Notes

This template follows Electron security best practices:

- **Context Isolation**: Enabled to prevent renderer from accessing Electron internals
- **No Node Integration**: Renderer cannot use Node.js directly
- **Preload Script**: Acts as secure bridge between main and renderer processes
- **Whitelisted IPC**: Only explicitly defined channels can be used
- **External Links**: Automatically open in default browser, not in app

## Learn More

- [Electron Documentation](https://www.electronjs.org/docs)
- [Vue 3 Documentation](https://vuejs.org/)
- [Vite Documentation](https://vitejs.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [electron-builder Documentation](https://www.electron.build/)

## Contributing

This template is meant to be forked and customized for your needs. Feel free to:
- Remove features you don't need
- Add your preferred tools and libraries
- Adjust the structure to match your workflow
- Share improvements back with the community

## License

MIT

---

**Ready to start coding?** See [CLAUDE.md](./CLAUDE.md) for AI-assisted development guidelines.
