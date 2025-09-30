const { contextBridge, ipcRenderer } = require('electron');

// Exponer API segura al renderer process
contextBridge.exposeInMainWorld('electronAPI', {
  // Datos
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: data => ipcRenderer.invoke('save-data', data),

  // Configuración
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: settings => ipcRenderer.invoke('save-settings', settings),

  // Notificaciones
  showNotification: options => ipcRenderer.invoke('show-notification', options),
  onCheckReminders: callback => ipcRenderer.on('check-reminders', callback),

  // Exportación
  exportData: options => ipcRenderer.invoke('export-data', options),
});
