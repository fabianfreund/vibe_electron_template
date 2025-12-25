import { BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'

export function initUpdater(_mainWindow: BrowserWindow): void {
  // Configure auto-updater
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  // Check for updates on startup
  autoUpdater.checkForUpdates()

  // Event handlers
  autoUpdater.on('update-available', (info) => {
    console.log('Update available:', info)
    // TODO: Show notification to user via IPC
    // mainWindow.webContents.send('update-available', info)
  })

  autoUpdater.on('update-downloaded', (info) => {
    console.log('Update downloaded:', info)
    // TODO: Prompt user to restart via IPC
    // mainWindow.webContents.send('update-downloaded', info)
  })

  autoUpdater.on('error', (err) => {
    console.error('Auto-updater error:', err)
  })
}
