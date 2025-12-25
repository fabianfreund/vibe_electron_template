import { app, BrowserWindow } from 'electron'
import { createWindow } from './window'
import { initUpdater } from './updater'

// Disable GPU acceleration in development for better compatibility
if (!app.isPackaged) {
  app.disableHardwareAcceleration()
}

// Set application name
app.setName('Vibe Electron Template')

// This method will be called when Electron has finished initialization
app.whenReady().then(async () => {
  const mainWindow = createWindow()

  // Initialize auto-updater in production
  if (app.isPackaged) {
    initUpdater(mainWindow)
  }

  app.on('activate', () => {
    // On macOS, re-create window when dock icon is clicked
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed, except on macOS
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
