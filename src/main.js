const { app, BrowserWindow, ipcMain, Notification, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const notifier = require('node-notifier');

let mainWindow;
const dataPath = path.join(app.getPath('userData'), 'data.json');
const settingsPath = path.join(app.getPath('userData'), 'settings.json');

// Crear ventana principal
function createWindow() {
  // Cargar configuración guardada
  const settings = loadSettings();

  mainWindow = new BrowserWindow({
    width: settings.windowWidth || 1400,
    height: settings.windowHeight || 900,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    icon: path.join(__dirname, 'assets/icons/icon.png'),
    titleBarStyle: 'default',
    backgroundColor: settings.theme === 'dark' ? '#1a1a1a' : '#fafafa',
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Guardar tamaño de ventana al cambiar
  mainWindow.on('resize', () => {
    const [width, height] = mainWindow.getSize();
    const settings = loadSettings();
    settings.windowWidth = width;
    settings.windowHeight = height;
    saveSettings(settings);
  });

  // Descomentar para DevTools en desarrollo
  // mainWindow.webContents.openDevTools();
}

// Inicializar datos si no existen
function initializeData() {
  if (!fs.existsSync(dataPath)) {
    const initialData = {
      projects: [
        {
          id: 'inbox',
          name: 'Bandeja de entrada',
          color: '#246fe0',
          isDefault: true,
          order: 0,
        },
      ],
      tasks: [],
      filters: [],
      tags: [],
      settings: {
        theme: 'light',
        notifications: true,
        syncEnabled: false,
        userId: null,
        syncToken: null,
      },
    };
    fs.writeFileSync(dataPath, JSON.stringify(initialData, null, 2));
  }

  if (!fs.existsSync(settingsPath)) {
    const initialSettings = {
      theme: 'light',
      notifications: true,
      windowWidth: 1400,
      windowHeight: 900,
    };
    fs.writeFileSync(settingsPath, JSON.stringify(initialSettings, null, 2));
  }
}

// Cargar configuración
function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      const data = fs.readFileSync(settingsPath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  return { theme: 'light', notifications: true };
}

// Guardar configuración
function saveSettings(settings) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

// Cargar datos
ipcMain.handle('load-data', async () => {
  try {
    const data = fs.readFileSync(dataPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error loading data:', error);
    return null;
  }
});

// Guardar datos
ipcMain.handle('save-data', async (event, data) => {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
    return { success: true };
  } catch (error) {
    console.error('Error saving data:', error);
    return { success: false, error: error.message };
  }
});

// Cargar configuración
ipcMain.handle('load-settings', async () => {
  return loadSettings();
});

// Guardar configuración
ipcMain.handle('save-settings', async (event, settings) => {
  saveSettings(settings);
  return { success: true };
});

// Mostrar notificación del sistema
ipcMain.handle('show-notification', async (event, { title, body, icon }) => {
  try {
    notifier.notify({
      title: title || 'Recordatorio',
      message: body || 'Tienes una tarea pendiente',
      icon: icon || path.join(__dirname, 'assets/icons/icon.png'),
      sound: true,
      wait: false,
    });
    return { success: true };
  } catch (error) {
    console.error('Error showing notification:', error);
    return { success: false, error: error.message };
  }
});

// Exportar datos
ipcMain.handle('export-data', async (event, { format, data }) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Exportar datos',
      defaultPath: `tareas-export-${Date.now()}.${format}`,
      filters: [{ name: format.toUpperCase(), extensions: [format] }],
    });

    if (!result.canceled && result.filePath) {
      let content = '';

      if (format === 'json') {
        content = JSON.stringify(data, null, 2);
      } else if (format === 'csv') {
        // Convertir a CSV
        const headers = ['Nombre', 'Descripción', 'Proyecto', 'Fecha', 'Prioridad', 'Estado', 'Etiquetas'];
        const rows = data.tasks.map(task => {
          const project = data.projects.find(p => p.id === task.projectId);
          return [
            task.name,
            task.description || '',
            project ? project.name : '',
            task.dueDate || '',
            `P${task.priority}`,
            task.completed ? 'Completada' : 'Pendiente',
            task.tags ? task.tags.join(', ') : '',
          ]
            .map(cell => `"${cell}"`)
            .join(',');
        });
        content = [headers.join(','), ...rows].join('\n');
      } else if (format === 'txt') {
        // Convertir a texto plano
        content = data.tasks
          .map(task => {
            const project = data.projects.find(p => p.id === task.projectId);
            return `- ${task.name}${task.dueDate ? ` (${task.dueDate})` : ''}${project ? ` [${project.name}]` : ''}`;
          })
          .join('\n');
      }

      fs.writeFileSync(result.filePath, content, 'utf8');
      return { success: true, path: result.filePath };
    }

    return { success: false, canceled: true };
  } catch (error) {
    console.error('Error exporting data:', error);
    return { success: false, error: error.message };
  }
});

// Eventos de la aplicación
app.whenReady().then(() => {
  initializeData();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Verificar recordatorios cada minuto
setInterval(() => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('check-reminders');
  }
}, 60000); // Cada 60 segundos
