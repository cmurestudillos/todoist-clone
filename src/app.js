// ==================== ESTADO GLOBAL ====================
let appData = {
  projects: [],
  tasks: [],
  filters: [],
  tags: [],
  settings: {
    theme: 'light',
    notifications: true,
    syncEnabled: false,
  },
};

let currentView = 'today';
let currentProjectId = null;
let currentFilterId = null;
let currentTagId = null;
let editingTaskId = null;
let selectedProjectColor = '#246fe0';
let selectedTagColor = '#246fe0';
let selectedTags = [];
let calendar = null;

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  await loadSettings();
  await SyncManager.init();
  initializeEventListeners();
  initializeKeyboardShortcuts();
  renderAll();
  startReminderChecker();
  updateSyncStatus();
});

// ==================== CARGA Y GUARDADO DE DATOS ====================
async function loadData() {
  try {
    const data = await window.electronAPI.loadData();
    if (data) {
      appData = data;
      // Asegurar que existen las propiedades nuevas
      if (!appData.tags) appData.tags = [];
      if (!appData.settings) appData.settings = { theme: 'light', notifications: true };
    }
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

async function saveData() {
  try {
    await window.electronAPI.saveData(appData);

    // Sincronizar con la nube si está habilitado
    if (appData.settings.syncEnabled && SyncManager.isAuthenticated()) {
      await SyncManager.syncData(appData);
    }
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

async function loadSettings() {
  try {
    const settings = await window.electronAPI.loadSettings();
    if (settings) {
      appData.settings = { ...appData.settings, ...settings };
      applyTheme(settings.theme || 'light');
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

async function saveSettings() {
  try {
    await window.electronAPI.saveSettings(appData.settings);
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

// ==================== TEMA OSCURO ====================
function applyTheme(theme) {
  if (theme === 'dark') {
    document.body.classList.add('dark-theme');
  } else {
    document.body.classList.remove('dark-theme');
  }
  appData.settings.theme = theme;
}

function toggleTheme() {
  const newTheme = appData.settings.theme === 'light' ? 'dark' : 'light';
  applyTheme(newTheme);
  saveSettings();
  updateThemeIcon();
}

function updateThemeIcon() {
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.textContent = appData.settings.theme === 'dark' ? '☀️' : '🌙';
  }
}

// ==================== ATAJOS DE TECLADO ====================
function initializeKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    // Ctrl/Cmd + K - Búsqueda
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      document.getElementById('global-search').focus();
    }

    // Ctrl/Cmd + N - Nueva tarea
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      showTaskForm();
    }

    // Ctrl/Cmd + P - Nuevo proyecto
    if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
      e.preventDefault();
      showProjectModal();
    }

    // Ctrl/Cmd + T - Cambiar tema
    if ((e.ctrlKey || e.metaKey) && e.key === 't') {
      e.preventDefault();
      toggleTheme();
    }

    // Ctrl/Cmd + E - Estadísticas
    if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
      e.preventDefault();
      showStatsModal();
    }

    // Ctrl/Cmd + S - Sincronizar
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      syncNow();
    }

    // Escape - Cerrar modales/formularios
    if (e.key === 'Escape') {
      hideAllModals();
      hideTaskForm();
    }
  });
}

// ==================== BÚSQUEDA GLOBAL ====================
function initializeGlobalSearch() {
  const searchInput = document.getElementById('global-search');
  const searchResults = document.getElementById('search-results');

  let searchTimeout;

  searchInput.addEventListener('input', e => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim().toLowerCase();

    if (query.length < 2) {
      searchResults.style.display = 'none';
      return;
    }

    searchTimeout = setTimeout(() => {
      performSearch(query);
    }, 300);
  });

  searchInput.addEventListener('blur', () => {
    setTimeout(() => {
      searchResults.style.display = 'none';
    }, 200);
  });
}

function performSearch(query) {
  const results = appData.tasks.filter(task => {
    if (task.completed) return false;

    const nameMatch = task.name.toLowerCase().includes(query);
    const descMatch = task.description && task.description.toLowerCase().includes(query);
    const projectMatch = appData.projects.find(p => p.id === task.projectId && p.name.toLowerCase().includes(query));
    const tagMatch =
      task.tags &&
      task.tags.some(tagId => {
        const tag = appData.tags.find(t => t.id === tagId);
        return tag && tag.name.toLowerCase().includes(query);
      });

    return nameMatch || descMatch || projectMatch || tagMatch;
  });

  displaySearchResults(results);
}

function displaySearchResults(results) {
  const searchResults = document.getElementById('search-results');

  if (results.length === 0) {
    searchResults.innerHTML = '<div class="search-no-results">No se encontraron resultados</div>';
    searchResults.style.display = 'block';
    return;
  }

  const html = results
    .slice(0, 10)
    .map(task => {
      const project = appData.projects.find(p => p.id === task.projectId);
      return `
            <div class="search-result-item" onclick="goToTask('${task.id}')">
                <div class="search-result-title">${escapeHtml(task.name)}</div>
                <div class="search-result-meta">
                    ${project ? `<span style="color: ${project.color}">${escapeHtml(project.name)}</span>` : ''}
                    ${task.dueDate ? `<span>📅 ${formatDate(task.dueDate)}</span>` : ''}
                </div>
            </div>
        `;
    })
    .join('');

  searchResults.innerHTML = html;
  searchResults.style.display = 'block';
}

function goToTask(taskId) {
  const task = appData.tasks.find(t => t.id === taskId);
  if (!task) return;

  // Cambiar a la vista del proyecto de la tarea
  currentView = 'project';
  currentProjectId = task.projectId;
  currentFilterId = null;
  currentTagId = null;

  updateActiveNav();
  renderTasks();

  // Cerrar búsqueda
  document.getElementById('global-search').value = '';
  document.getElementById('search-results').style.display = 'none';

  // Hacer scroll a la tarea
  setTimeout(() => {
    const taskElement = document.querySelector(`[data-task-id="${taskId}"]`);
    if (taskElement) {
      taskElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      taskElement.style.animation = 'highlight 1s';
    }
  }, 100);
}

// ==================== RECORDATORIOS ====================
function startReminderChecker() {
  // Revisar recordatorios cada minuto
  setInterval(checkReminders, 60000);

  // Revisar inmediatamente
  checkReminders();
}

async function checkReminders() {
  if (!appData.settings.notifications) return;

  const now = new Date();
  const nowTime = now.getTime();

  appData.tasks.forEach(async task => {
    if (task.completed || !task.reminder || !task.dueDate) return;

    const taskDateTime = new Date(task.dueDate);
    if (task.reminderTime) {
      const [hours, minutes] = task.reminderTime.split(':');
      taskDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    }

    const taskTime = taskDateTime.getTime();
    const diff = taskTime - nowTime;

    // Notificar 15 minutos antes
    if (diff > 0 && diff <= 15 * 60 * 1000 && !task.reminded) {
      await showReminder(task);
      task.reminded = true;
      await saveData();
    }
  });
}

async function showReminder(task) {
  const project = appData.projects.find(p => p.id === task.projectId);

  await window.electronAPI.showNotification({
    title: '🔔 Recordatorio de Tarea',
    body: `${task.name}${project ? ` - ${project.name}` : ''}`,
  });
}

// ==================== EVENT LISTENERS ====================
function initializeEventListeners() {
  // Navegación
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', e => {
      const view = btn.dataset.view;

      if (view === 'calendar') {
        showCalendarView();
      } else {
        hideCalendarView();
        currentView = view;
        currentProjectId = null;
        currentFilterId = null;
        currentTagId = null;
        updateActiveNav();
        renderTasks();
      }
    });
  });

  // Búsqueda global
  initializeGlobalSearch();

  // Tema
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);

  // Estadísticas
  document.getElementById('stats-btn').addEventListener('click', showStatsModal);

  // Sincronización
  document.getElementById('sync-btn').addEventListener('click', syncNow);

  // Configuración
  document.getElementById('settings-btn').addEventListener('click', showSettingsModal);

  // Exportación
  document.getElementById('export-btn').addEventListener('click', showExportModal);

  // Añadir tarea rápido
  document.getElementById('quick-add-btn').addEventListener('click', showTaskForm);
  document.getElementById('save-task-btn').addEventListener('click', saveTask);
  document.getElementById('cancel-task-btn').addEventListener('click', hideTaskForm);

  // Subtareas
  document.getElementById('add-subtask-btn').addEventListener('click', addSubtaskInput);

  // Etiquetas en formulario
  document.getElementById('task-tags-btn').addEventListener('click', toggleTagsDropdown);

  // Proyectos
  document.getElementById('add-project-btn').addEventListener('click', showProjectModal);
  document.getElementById('save-project-btn').addEventListener('click', saveProject);
  document.getElementById('cancel-project-btn').addEventListener('click', hideProjectModal);

  // Etiquetas
  document.getElementById('add-tag-btn').addEventListener('click', showTagModal);
  document.getElementById('save-tag-btn').addEventListener('click', saveTag);
  document.getElementById('cancel-tag-btn').addEventListener('click', hideTagModal);

  // Filtros
  document.getElementById('add-filter-btn').addEventListener('click', showFilterModal);
  document.getElementById('save-filter-btn').addEventListener('click', saveFilter);
  document.getElementById('cancel-filter-btn').addEventListener('click', hideFilterModal);

  // Selector de color
  document.querySelectorAll('.color-option').forEach(btn => {
    btn.addEventListener('click', e => {
      const modal = btn.closest('.modal');
      modal.querySelectorAll('.color-option').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');

      if (modal.id === 'project-modal') {
        selectedProjectColor = btn.dataset.color;
      } else if (modal.id === 'tag-modal') {
        selectedTagColor = btn.dataset.color;
      }
    });
  });

  // Enter para guardar
  document.getElementById('task-name-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveTask();
    }
  });

  document.getElementById('project-name-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveProject();
    }
  });

  // Modales
  document.getElementById('close-stats-btn')?.addEventListener('click', hideStatsModal);
  document.getElementById('close-settings-btn')?.addEventListener('click', hideSettingsModal);
  document.getElementById('cancel-export-btn')?.addEventListener('click', hideExportModal);

  // Exportación
  document.querySelectorAll('.btn-export').forEach(btn => {
    btn.addEventListener('click', () => exportData(btn.dataset.format));
  });

  // Configuración - Settings
  document.getElementById('setting-dark-theme')?.addEventListener('change', e => {
    applyTheme(e.target.checked ? 'dark' : 'light');
    saveSettings();
  });

  document.getElementById('setting-notifications')?.addEventListener('change', e => {
    appData.settings.notifications = e.target.checked;
    saveSettings();
  });

  // Auth
  document.getElementById('sync-login-btn')?.addEventListener('click', showAuthModal);
  document.getElementById('sync-logout-btn')?.addEventListener('click', logout);
  document.getElementById('auth-submit-btn')?.addEventListener('click', handleAuth);
  document.getElementById('auth-switch-btn')?.addEventListener('click', toggleAuthMode);
  document.getElementById('auth-cancel-btn')?.addEventListener('click', hideAuthModal);
}
// ==================== RENDERIZADO ====================
function renderAll() {
  renderProjects();
  renderTags();
  renderFilters();
  renderTasks();
  updateCounts();
  updateThemeIcon();
}

function renderProjects() {
  const container = document.getElementById('projects-list');
  const projectSelect = document.getElementById('task-project-input');

  container.innerHTML = '';
  projectSelect.innerHTML = '';

  appData.projects.forEach(project => {
    // Item en sidebar
    const item = document.createElement('div');
    item.className = 'project-item';
    if (currentProjectId === project.id) {
      item.classList.add('active');
    }

    const tasksInProject = appData.tasks.filter(t => t.projectId === project.id && !t.completed).length;

    item.innerHTML = `
            <span class="project-color" style="background: ${project.color}"></span>
            <span class="project-name">${escapeHtml(project.name)}</span>
            <span class="project-count">${tasksInProject}</span>
            ${
              !project.isDefault
                ? `
                <div class="project-actions">
                    <button class="action-btn" onclick="deleteProject('${project.id}')" title="Eliminar">🗑️</button>
                </div>
            `
                : ''
            }
        `;

    item.addEventListener('click', e => {
      if (!e.target.classList.contains('action-btn')) {
        hideCalendarView();
        currentView = 'project';
        currentProjectId = project.id;
        currentFilterId = null;
        currentTagId = null;
        updateActiveNav();
        renderTasks();
      }
    });

    container.appendChild(item);

    // Opción en select
    const option = document.createElement('option');
    option.value = project.id;
    option.textContent = project.name;
    projectSelect.appendChild(option);
  });
}

function renderTags() {
  const container = document.getElementById('tags-list');
  container.innerHTML = '';

  appData.tags.forEach(tag => {
    const item = document.createElement('div');
    item.className = 'filter-item';
    if (currentTagId === tag.id) {
      item.classList.add('active');
    }

    const tasksWithTag = appData.tasks.filter(t => !t.completed && t.tags && t.tags.includes(tag.id)).length;

    item.innerHTML = `
            <span class="tag-color" style="background: ${tag.color}; width: 10px; height: 10px; border-radius: 50%; display: inline-block;"></span>
            <span class="filter-name">${escapeHtml(tag.name)}</span>
            <span class="filter-count">${tasksWithTag}</span>
            <div class="filter-actions">
                <button class="action-btn" onclick="deleteTag('${tag.id}')" title="Eliminar">🗑️</button>
            </div>
        `;

    item.addEventListener('click', e => {
      if (!e.target.classList.contains('action-btn')) {
        hideCalendarView();
        currentView = 'tag';
        currentTagId = tag.id;
        currentProjectId = null;
        currentFilterId = null;
        updateActiveNav();
        renderTasks();
      }
    });

    container.appendChild(item);
  });
}

function renderFilters() {
  const container = document.getElementById('filters-list');
  container.innerHTML = '';

  appData.filters.forEach(filter => {
    const item = document.createElement('div');
    item.className = 'filter-item';
    if (currentFilterId === filter.id) {
      item.classList.add('active');
    }

    const tasksInFilter = getFilteredTasks(filter.query).length;

    item.innerHTML = `
            <span class="icon">🔍</span>
            <span class="filter-name">${escapeHtml(filter.name)}</span>
            <span class="filter-count">${tasksInFilter}</span>
            <div class="filter-actions">
                <button class="action-btn" onclick="deleteFilter('${filter.id}')" title="Eliminar">🗑️</button>
            </div>
        `;

    item.addEventListener('click', e => {
      if (!e.target.classList.contains('action-btn')) {
        hideCalendarView();
        currentView = 'filter';
        currentFilterId = filter.id;
        currentProjectId = null;
        currentTagId = null;
        updateActiveNav();
        renderTasks();
      }
    });

    container.appendChild(item);
  });
}

function renderTasks() {
  const container = document.getElementById('tasks-list');
  const emptyState = document.getElementById('empty-state');
  const viewTitle = document.getElementById('view-title');

  let tasksToShow = [];
  let title = '';

  // Determinar qué tareas mostrar
  if (currentView === 'today') {
    title = 'Hoy';
    tasksToShow = getTodayTasks();
  } else if (currentView === 'upcoming') {
    title = 'Próximas';
    tasksToShow = getUpcomingTasks();
  } else if (currentView === 'all') {
    title = 'Todas las tareas';
    tasksToShow = appData.tasks.filter(t => !t.completed);
  } else if (currentView === 'project' && currentProjectId) {
    const project = appData.projects.find(p => p.id === currentProjectId);
    title = project ? project.name : 'Proyecto';
    tasksToShow = appData.tasks.filter(t => t.projectId === currentProjectId && !t.completed);
  } else if (currentView === 'tag' && currentTagId) {
    const tag = appData.tags.find(t => t.id === currentTagId);
    title = tag ? `🏷️ ${tag.name}` : 'Etiqueta';
    tasksToShow = appData.tasks.filter(t => !t.completed && t.tags && t.tags.includes(currentTagId));
  } else if (currentView === 'filter' && currentFilterId) {
    const filter = appData.filters.find(f => f.id === currentFilterId);
    title = filter ? filter.name : 'Filtro';
    tasksToShow = getFilteredTasks(filter ? filter.query : '');
  }

  viewTitle.textContent = title;

  // Ordenar tareas por prioridad y fecha
  tasksToShow.sort((a, b) => {
    if (a.priority !== b.priority) {
      return a.priority - b.priority;
    }
    if (a.dueDate && b.dueDate) {
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return 0;
  });

  // Renderizar
  if (tasksToShow.length === 0) {
    container.innerHTML = '';
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
    container.innerHTML = '';

    tasksToShow.forEach(task => {
      const taskEl = createTaskElement(task);
      container.appendChild(taskEl);
    });
  }
}

function createTaskElement(task) {
  const div = document.createElement('div');
  div.className = 'task-item';
  div.dataset.taskId = task.id;

  const project = appData.projects.find(p => p.id === task.projectId);
  const priorityClass = `priority-${task.priority}`;

  let dateInfo = '';
  if (task.dueDate) {
    const dateClass = getDateClass(task.dueDate);
    const dateText = formatDate(task.dueDate);
    const timeText = task.reminderTime ? ` ${task.reminderTime}` : '';
    dateInfo = `<span class="task-date ${dateClass}">📅 ${dateText}${timeText}</span>`;
  }

  let durationInfo = '';
  if (task.duration) {
    durationInfo = `<span class="task-duration-tag">⏱️ ${task.duration} min</span>`;
  }

  let tagsInfo = '';
  if (task.tags && task.tags.length > 0) {
    const taskTags = task.tags
      .map(tagId => {
        const tag = appData.tags.find(t => t.id === tagId);
        return tag
          ? `<span class="task-tag" style="background: ${tag.color}20; color: ${tag.color}; border: 1px solid ${tag.color}">${escapeHtml(tag.name)}</span>`
          : '';
      })
      .join('');
    tagsInfo = taskTags;
  }

  let subtasksInfo = '';
  if (task.subtasks && task.subtasks.length > 0) {
    const completedSubtasks = task.subtasks.filter(st => st.completed).length;
    subtasksInfo = `<span class="task-subtasks-count">☑️ ${completedSubtasks}/${task.subtasks.length}</span>`;
  }

  div.innerHTML = `
        <div class="task-checkbox ${priorityClass}" onclick="completeTask('${task.id}')"></div>
        <div class="task-content">
            <div class="task-title">${escapeHtml(task.name)}</div>
            ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
            ${
              task.subtasks && task.subtasks.length > 0
                ? `
                <div class="task-subtasks">
                    ${task.subtasks
                      .map(
                        st => `
                        <div class="subtask-item ${st.completed ? 'completed' : ''}">
                            <input type="checkbox" 
                                   ${st.completed ? 'checked' : ''}
                                   onchange="toggleSubtask('${task.id}', '${st.id}')">
                            <span>${escapeHtml(st.name)}</span>
                        </div>
                    `
                      )
                      .join('')}
                </div>
            `
                : ''
            }
            <div class="task-meta">
                ${dateInfo}
                ${project ? `<span class="task-project-tag" style="color: ${project.color}">${escapeHtml(project.name)}</span>` : ''}
                ${durationInfo}
                ${subtasksInfo}
                ${tagsInfo}
            </div>
        </div>
        <div class="task-actions">
            <button class="action-btn" onclick="editTask('${task.id}')" title="Editar">✏️</button>
            <button class="action-btn" onclick="deleteTask('${task.id}')" title="Eliminar">🗑️</button>
        </div>
    `;

  return div;
}

// ==================== GESTIÓN DE TAREAS ====================
function showTaskForm() {
  const form = document.getElementById('task-form');
  const quickAddBtn = document.getElementById('quick-add-btn');

  form.style.display = 'block';
  quickAddBtn.style.display = 'none';

  document.getElementById('task-name-input').focus();

  // Preseleccionar proyecto si estamos en vista de proyecto
  if (currentProjectId) {
    document.getElementById('task-project-input').value = currentProjectId;
  }

  // Limpiar subtareas
  document.getElementById('subtasks-list').innerHTML = '';
}

function hideTaskForm() {
  const form = document.getElementById('task-form');
  const quickAddBtn = document.getElementById('quick-add-btn');

  form.style.display = 'none';
  quickAddBtn.style.display = 'flex';

  clearTaskForm();
}

function clearTaskForm() {
  document.getElementById('task-name-input').value = '';
  document.getElementById('task-description-input').value = '';
  document.getElementById('task-date-input').value = '';
  document.getElementById('task-time-input').value = '';
  document.getElementById('task-priority-input').value = '4';
  document.getElementById('task-project-input').value = 'inbox';
  document.getElementById('task-duration-input').value = '';
  document.getElementById('task-reminder-input').checked = false;
  document.getElementById('subtasks-list').innerHTML = '';
  selectedTags = [];
  editingTaskId = null;
}

function saveTask() {
  const name = document.getElementById('task-name-input').value.trim();

  if (!name) {
    alert('Por favor ingresa un nombre para la tarea');
    return;
  }

  // Obtener subtareas
  const subtaskInputs = document.querySelectorAll('.subtask-input');
  const subtasks = [];
  subtaskInputs.forEach(input => {
    const text = input.value.trim();
    if (text) {
      subtasks.push({
        id: generateId(),
        name: text,
        completed: false,
      });
    }
  });

  const task = {
    id: editingTaskId || generateId(),
    name: name,
    description: document.getElementById('task-description-input').value.trim(),
    dueDate: document.getElementById('task-date-input').value,
    reminderTime: document.getElementById('task-time-input').value,
    reminder: document.getElementById('task-reminder-input').checked,
    reminded: false,
    priority: parseInt(document.getElementById('task-priority-input').value),
    projectId: document.getElementById('task-project-input').value,
    duration: parseInt(document.getElementById('task-duration-input').value) || null,
    tags: [...selectedTags],
    subtasks: subtasks,
    completed: false,
    createdAt: editingTaskId ? appData.tasks.find(t => t.id === editingTaskId).createdAt : new Date().toISOString(),
  };

  if (editingTaskId) {
    const index = appData.tasks.findIndex(t => t.id === editingTaskId);
    appData.tasks[index] = task;
  } else {
    appData.tasks.push(task);
  }

  saveData();
  hideTaskForm();
  renderAll();

  // Actualizar calendario si está visible
  if (calendar && document.getElementById('calendar-view').style.display !== 'none') {
    calendar.updateTasks(appData.tasks);
  }
}

function editTask(taskId) {
  const task = appData.tasks.find(t => t.id === taskId);
  if (!task) return;

  editingTaskId = taskId;

  document.getElementById('task-name-input').value = task.name;
  document.getElementById('task-description-input').value = task.description || '';
  document.getElementById('task-date-input').value = task.dueDate || '';
  document.getElementById('task-time-input').value = task.reminderTime || '';
  document.getElementById('task-priority-input').value = task.priority;
  document.getElementById('task-project-input').value = task.projectId;
  document.getElementById('task-duration-input').value = task.duration || '';
  document.getElementById('task-reminder-input').checked = task.reminder || false;

  // Cargar subtareas
  const subtasksList = document.getElementById('subtasks-list');
  subtasksList.innerHTML = '';
  if (task.subtasks) {
    task.subtasks.forEach(st => {
      addSubtaskInput(st.name);
    });
  }

  // Cargar etiquetas
  selectedTags = task.tags ? [...task.tags] : [];
  updateTagsButton();

  showTaskForm();
}

function deleteTask(taskId) {
  if (confirm('¿Eliminar esta tarea?')) {
    appData.tasks = appData.tasks.filter(t => t.id !== taskId);
    saveData();
    renderAll();

    if (calendar && document.getElementById('calendar-view').style.display !== 'none') {
      calendar.updateTasks(appData.tasks);
    }
  }
}

function completeTask(taskId) {
  const task = appData.tasks.find(t => t.id === taskId);
  if (task) {
    task.completed = true;
    task.completedAt = new Date().toISOString();
    saveData();
    renderAll();

    if (calendar && document.getElementById('calendar-view').style.display !== 'none') {
      calendar.updateTasks(appData.tasks);
    }
  }
}

function toggleSubtask(taskId, subtaskId) {
  const task = appData.tasks.find(t => t.id === taskId);
  if (!task || !task.subtasks) return;

  const subtask = task.subtasks.find(st => st.id === subtaskId);
  if (subtask) {
    subtask.completed = !subtask.completed;
    saveData();
    renderAll();
  }
}

// ==================== SUBTAREAS ====================
function addSubtaskInput(value = '') {
  const subtasksList = document.getElementById('subtasks-list');
  const subtaskItem = document.createElement('div');
  subtaskItem.className = 'subtask-input-container';

  subtaskItem.innerHTML = `
        <input type="text" 
               class="subtask-input" 
               placeholder="Nombre de la subtarea"
               value="${escapeHtml(value)}">
        <button type="button" class="btn-remove-subtask" onclick="this.parentElement.remove()">✕</button>
    `;

  subtasksList.appendChild(subtaskItem);
  subtaskItem.querySelector('input').focus();
}

// ==================== ETIQUETAS ====================
function showTagModal() {
  document.getElementById('tag-modal').style.display = 'flex';
  document.getElementById('tag-name-input').value = '';
  document.getElementById('tag-name-input').focus();

  const tagModal = document.getElementById('tag-modal');
  tagModal.querySelectorAll('.color-option').forEach((btn, i) => {
    btn.classList.toggle('selected', i === 0);
  });
  selectedTagColor = '#246fe0';
}

function hideTagModal() {
  document.getElementById('tag-modal').style.display = 'none';
}

function saveTag() {
  const name = document.getElementById('tag-name-input').value.trim();

  if (!name) {
    alert('Por favor ingresa un nombre para la etiqueta');
    return;
  }

  const tag = {
    id: generateId(),
    name: name,
    color: selectedTagColor,
  };

  appData.tags.push(tag);
  saveData();
  hideTagModal();
  renderAll();
}

function deleteTag(tagId) {
  if (confirm('¿Eliminar esta etiqueta? Se quitará de todas las tareas.')) {
    // Quitar etiqueta de todas las tareas
    appData.tasks.forEach(task => {
      if (task.tags) {
        task.tags = task.tags.filter(t => t !== tagId);
      }
    });

    appData.tags = appData.tags.filter(t => t.id !== tagId);

    if (currentTagId === tagId) {
      currentView = 'today';
      currentTagId = null;
    }

    saveData();
    renderAll();
  }
}

function toggleTagsDropdown() {
  const dropdown = document.getElementById('tags-dropdown');
  const isVisible = dropdown.style.display === 'block';

  if (isVisible) {
    dropdown.style.display = 'none';
  } else {
    renderTagsDropdown();
    dropdown.style.display = 'block';
  }
}

function renderTagsDropdown() {
  const dropdown = document.getElementById('tags-dropdown');

  if (appData.tags.length === 0) {
    dropdown.innerHTML =
      '<div class="no-tags">No hay etiquetas. <button onclick="showTagModal()">Crear una</button></div>';
    return;
  }

  const html = appData.tags
    .map(tag => {
      const isSelected = selectedTags.includes(tag.id);
      return `
            <label class="tag-checkbox-item">
                <input type="checkbox" 
                       ${isSelected ? 'checked' : ''}
                       onchange="toggleTagSelection('${tag.id}')">
                <span class="tag-color-dot" style="background: ${tag.color}"></span>
                <span>${escapeHtml(tag.name)}</span>
            </label>
        `;
    })
    .join('');

  dropdown.innerHTML = html;
}

function toggleTagSelection(tagId) {
  const index = selectedTags.indexOf(tagId);
  if (index > -1) {
    selectedTags.splice(index, 1);
  } else {
    selectedTags.push(tagId);
  }
  updateTagsButton();
}

function updateTagsButton() {
  const btn = document.getElementById('task-tags-btn');
  if (selectedTags.length > 0) {
    btn.textContent = `🏷️ Etiquetas (${selectedTags.length})`;
    btn.style.background = '#e8f5e9';
  } else {
    btn.textContent = '🏷️ Etiquetas';
    btn.style.background = '';
  }
}

// ==================== PROYECTOS ====================
function showProjectModal() {
  document.getElementById('project-modal').style.display = 'flex';
  document.getElementById('project-name-input').value = '';
  document.getElementById('project-name-input').focus();

  const projectModal = document.getElementById('project-modal');
  projectModal.querySelectorAll('.color-option').forEach((btn, i) => {
    btn.classList.toggle('selected', i === 0);
  });
  selectedProjectColor = '#246fe0';
}

function hideProjectModal() {
  document.getElementById('project-modal').style.display = 'none';
}

function saveProject() {
  const name = document.getElementById('project-name-input').value.trim();

  if (!name) {
    alert('Por favor ingresa un nombre para el proyecto');
    return;
  }

  const project = {
    id: generateId(),
    name: name,
    color: selectedProjectColor,
    isDefault: false,
    order: appData.projects.length,
  };

  appData.projects.push(project);
  saveData();
  hideProjectModal();
  renderAll();
}

function deleteProject(projectId) {
  const project = appData.projects.find(p => p.id === projectId);

  if (project && project.isDefault) {
    alert('No puedes eliminar la Bandeja de entrada');
    return;
  }

  if (confirm('¿Eliminar este proyecto? Las tareas se moverán a la Bandeja de entrada.')) {
    // Mover tareas a inbox
    appData.tasks.forEach(task => {
      if (task.projectId === projectId) {
        task.projectId = 'inbox';
      }
    });

    appData.projects = appData.projects.filter(p => p.id !== projectId);

    if (currentProjectId === projectId) {
      currentView = 'today';
      currentProjectId = null;
    }

    saveData();
    renderAll();
  }
}

// ==================== FILTROS ====================
function showFilterModal() {
  document.getElementById('filter-modal').style.display = 'flex';
  document.getElementById('filter-name-input').value = '';
  document.getElementById('filter-query-input').value = '';
  document.getElementById('filter-name-input').focus();
}

function hideFilterModal() {
  document.getElementById('filter-modal').style.display = 'none';
}

function saveFilter() {
  const name = document.getElementById('filter-name-input').value.trim();
  const query = document.getElementById('filter-query-input').value.trim();

  if (!name) {
    alert('Por favor ingresa un nombre para el filtro');
    return;
  }

  const filter = {
    id: generateId(),
    name: name,
    query: query,
  };

  appData.filters.push(filter);
  saveData();
  hideFilterModal();
  renderAll();
}

function deleteFilter(filterId) {
  if (confirm('¿Eliminar este filtro?')) {
    appData.filters = appData.filters.filter(f => f.id !== filterId);

    if (currentFilterId === filterId) {
      currentView = 'today';
      currentFilterId = null;
    }

    saveData();
    renderAll();
  }
}

function getFilteredTasks(query) {
  if (!query) return [];

  const queryLower = query.toLowerCase();

  return appData.tasks.filter(task => {
    if (task.completed) return false;

    // Filtro por prioridad
    if (queryLower.includes('prioridad:1') || queryLower.includes('p1')) {
      if (task.priority !== 1) return false;
    }
    if (queryLower.includes('prioridad:2') || queryLower.includes('p2')) {
      if (task.priority !== 2) return false;
    }
    if (queryLower.includes('prioridad:3') || queryLower.includes('p3')) {
      if (task.priority !== 3) return false;
    }

    // Filtro por fecha
    if (queryLower.includes('hoy') || queryLower.includes('today')) {
      if (!isToday(task.dueDate)) return false;
    }
    if (queryLower.includes('sin fecha') || queryLower.includes('no date')) {
      if (task.dueDate) return false;
    }

    // Filtro por proyecto
    const projectMatch = queryLower.match(/proyecto:(\w+)/);
    if (projectMatch) {
      const projectName = projectMatch[1];
      const project = appData.projects.find(p => p.name.toLowerCase().includes(projectName));
      if (!project || task.projectId !== project.id) return false;
    }

    // Filtro por etiqueta
    const tagMatch = queryLower.match(/etiqueta:(\w+)/);
    if (tagMatch) {
      const tagName = tagMatch[1];
      const tag = appData.tags.find(t => t.name.toLowerCase().includes(tagName));
      if (!tag || !task.tags || !task.tags.includes(tag.id)) return false;
    }

    return true;
  });
}
// ==================== CALENDARIO ====================
function showCalendarView() {
  document.getElementById('calendar-view').style.display = 'block';
  document.getElementById('tasks-view').style.display = 'none';
  document.getElementById('view-title').textContent = 'Calendario';

  if (!calendar) {
    calendar = new SimpleCalendar('calendar', {
      tasks: appData.tasks,
      onDateClick: date => {
        // Crear tarea con fecha preseleccionada
        showTaskForm();
        document.getElementById('task-date-input').value = date;
      },
      onTaskClick: taskId => {
        editTask(taskId);
      },
    });
  }

  calendar.updateTasks(appData.tasks);
}

function hideCalendarView() {
  document.getElementById('calendar-view').style.display = 'none';
  document.getElementById('tasks-view').style.display = 'block';
}

// ==================== ESTADÍSTICAS ====================
function showStatsModal() {
  document.getElementById('stats-modal').style.display = 'flex';
  calculateStats();
  renderCharts();
}

function hideStatsModal() {
  document.getElementById('stats-modal').style.display = 'none';
}

function calculateStats() {
  const totalTasks = appData.tasks.length;
  const completedTasks = appData.tasks.filter(t => t.completed).length;
  const pendingTasks = appData.tasks.filter(t => !t.completed).length;
  const totalProjects = appData.projects.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  document.getElementById('stat-completed').textContent = completedTasks;
  document.getElementById('stat-pending').textContent = pendingTasks;
  document.getElementById('stat-projects').textContent = totalProjects;
  document.getElementById('stat-completion').textContent = completionRate + '%';
}

function renderCharts() {
  // Gráfico de prioridades
  renderPriorityChart();

  // Gráfico de proyectos
  renderProjectChart();

  // Gráfico de completitud
  renderCompletionChart();
}

function renderPriorityChart() {
  const ctx = document.getElementById('priority-chart');
  if (!ctx) return;

  const priorities = [1, 2, 3, 4];
  const data = priorities.map(p => appData.tasks.filter(t => !t.completed && t.priority === p).length);

  // Destruir gráfico anterior si existe
  if (ctx.chart) {
    ctx.chart.destroy();
  }

  ctx.chart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['P1 - Alta', 'P2 - Media-Alta', 'P3 - Media', 'P4 - Baja'],
      datasets: [
        {
          data: data,
          backgroundColor: ['#d1453b', '#eb8909', '#246fe0', '#808080'],
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
        },
      },
    },
  });
}

function renderProjectChart() {
  const ctx = document.getElementById('project-chart');
  if (!ctx) return;

  const topProjects = appData.projects.slice(0, 5);
  const labels = topProjects.map(p => p.name);
  const data = topProjects.map(p => appData.tasks.filter(t => !t.completed && t.projectId === p.id).length);
  const colors = topProjects.map(p => p.color);

  // Destruir gráfico anterior si existe
  if (ctx.chart) {
    ctx.chart.destroy();
  }

  ctx.chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Tareas pendientes',
          data: data,
          backgroundColor: colors,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
          },
        },
      },
    },
  });
}

function renderCompletionChart() {
  const ctx = document.getElementById('completion-chart');
  if (!ctx) return;

  // Últimos 7 días
  const last7Days = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    last7Days.push(date);
  }

  const labels = last7Days.map(d => {
    const day = d.getDate();
    const month = d.getMonth() + 1;
    return `${day}/${month}`;
  });

  const data = last7Days.map(date => {
    const dateStr = date.toISOString().split('T')[0];
    return appData.tasks.filter(t => {
      if (!t.completed || !t.completedAt) return false;
      const completedDate = t.completedAt.split('T')[0];
      return completedDate === dateStr;
    }).length;
  });

  // Destruir gráfico anterior si existe
  if (ctx.chart) {
    ctx.chart.destroy();
  }

  ctx.chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Tareas completadas',
          data: data,
          borderColor: '#299438',
          backgroundColor: 'rgba(41, 148, 56, 0.1)',
          fill: true,
          tension: 0.4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
          },
        },
      },
    },
  });
}

// ==================== EXPORTACIÓN ====================
function showExportModal() {
  document.getElementById('export-modal').style.display = 'flex';
}

function hideExportModal() {
  document.getElementById('export-modal').style.display = 'none';
}

async function exportData(format) {
  try {
    const result = await window.electronAPI.exportData({
      format: format,
      data: appData,
    });

    if (result.success) {
      alert('Datos exportados correctamente');
      hideExportModal();
    } else if (!result.canceled) {
      alert('Error al exportar: ' + (result.error || 'Error desconocido'));
    }
  } catch (error) {
    console.error('Error exporting:', error);
    alert('Error al exportar los datos');
  }
}

// ==================== CONFIGURACIÓN ====================
function showSettingsModal() {
  document.getElementById('settings-modal').style.display = 'flex';

  // Actualizar valores
  document.getElementById('setting-dark-theme').checked = appData.settings.theme === 'dark';
  document.getElementById('setting-notifications').checked = appData.settings.notifications;

  updateSyncStatus();
}

function hideSettingsModal() {
  document.getElementById('settings-modal').style.display = 'none';
}

// ==================== SINCRONIZACIÓN ====================
function updateSyncStatus() {
  const statusEl = document.getElementById('sync-status');
  const loginBtn = document.getElementById('sync-login-btn');
  const logoutBtn = document.getElementById('sync-logout-btn');

  if (!statusEl) return;

  if (SyncManager.isAuthenticated()) {
    const user = SyncManager.getUser();
    statusEl.innerHTML = `<span class="status-online">✅ Conectado como ${escapeHtml(user.email)}</span>`;
    loginBtn.style.display = 'none';
    logoutBtn.style.display = 'block';
    appData.settings.syncEnabled = true;
  } else {
    statusEl.innerHTML = '<span class="status-offline">❌ Sin conexión</span>';
    loginBtn.style.display = 'block';
    logoutBtn.style.display = 'none';
    appData.settings.syncEnabled = false;
  }
}

async function syncNow() {
  if (!SyncManager.isAuthenticated()) {
    alert('Debes iniciar sesión para sincronizar');
    return;
  }

  const syncBtn = document.getElementById('sync-btn');
  syncBtn.disabled = true;
  syncBtn.textContent = '⏳';

  try {
    const result = await SyncManager.syncData(appData);

    if (result.success) {
      // Opcional: obtener datos del servidor
      const fetchResult = await SyncManager.fetchData();
      if (fetchResult.success) {
        // Merge de datos (simple: servidor gana)
        appData = { ...appData, ...fetchResult.data };
        await saveData();
        renderAll();
      }

      alert('✅ Sincronización completada');
    } else {
      alert('❌ Error al sincronizar: ' + result.error);
    }
  } catch (error) {
    console.error('Sync error:', error);
    alert('Error de conexión');
  } finally {
    syncBtn.disabled = false;
    syncBtn.textContent = '🔄';
  }
}

// ==================== AUTENTICACIÓN ====================
let isRegisterMode = false;

function showAuthModal() {
  document.getElementById('auth-modal').style.display = 'flex';
  isRegisterMode = false;
  updateAuthModal();
}

function hideAuthModal() {
  document.getElementById('auth-modal').style.display = 'none';
  document.getElementById('auth-email').value = '';
  document.getElementById('auth-password').value = '';
  document.getElementById('auth-name').value = '';
  document.getElementById('auth-error').style.display = 'none';
}

function toggleAuthMode() {
  isRegisterMode = !isRegisterMode;
  updateAuthModal();
}

function updateAuthModal() {
  const title = document.getElementById('auth-title');
  const nameInput = document.getElementById('auth-name');
  const submitBtn = document.getElementById('auth-submit-btn');
  const switchText = document.getElementById('auth-switch-text');
  const switchBtn = document.getElementById('auth-switch-btn');

  if (isRegisterMode) {
    title.textContent = '📝 Registrarse';
    nameInput.style.display = 'block';
    submitBtn.textContent = 'Registrarse';
    switchText.textContent = '¿Ya tienes cuenta?';
    switchBtn.textContent = 'Iniciar sesión';
  } else {
    title.textContent = '🔐 Iniciar Sesión';
    nameInput.style.display = 'none';
    submitBtn.textContent = 'Iniciar Sesión';
    switchText.textContent = '¿No tienes cuenta?';
    switchBtn.textContent = 'Registrarse';
  }
}

async function handleAuth() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-password').value;
  const name = document.getElementById('auth-name').value.trim();
  const errorEl = document.getElementById('auth-error');

  errorEl.style.display = 'none';

  if (!email || !password) {
    errorEl.textContent = 'Por favor completa todos los campos';
    errorEl.style.display = 'block';
    return;
  }

  if (isRegisterMode && !name) {
    errorEl.textContent = 'Por favor ingresa tu nombre';
    errorEl.style.display = 'block';
    return;
  }

  const submitBtn = document.getElementById('auth-submit-btn');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Procesando...';

  try {
    let result;

    if (isRegisterMode) {
      result = await SyncManager.register(email, password, name);
    } else {
      result = await SyncManager.login(email, password);
    }

    if (result.success) {
      hideAuthModal();
      updateSyncStatus();

      // Sincronizar datos inmediatamente
      await syncNow();
    } else {
      errorEl.textContent = result.error || 'Error desconocido';
      errorEl.style.display = 'block';
    }
  } catch (error) {
    console.error('Auth error:', error);
    errorEl.textContent = 'Error de conexión con el servidor';
    errorEl.style.display = 'block';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = isRegisterMode ? 'Registrarse' : 'Iniciar Sesión';
  }
}

function logout() {
  if (confirm('¿Cerrar sesión? Los datos locales se mantendrán.')) {
    SyncManager.logout();
    updateSyncStatus();
    hideSettingsModal();
  }
}

// ==================== FUNCIONES DE UTILIDAD ====================
function getTodayTasks() {
  return appData.tasks.filter(task => !task.completed && task.dueDate && isToday(task.dueDate));
}

function getUpcomingTasks() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return appData.tasks.filter(task => {
    if (task.completed || !task.dueDate) return false;
    const taskDate = new Date(task.dueDate);
    return taskDate > today;
  });
}

function isToday(dateString) {
  if (!dateString) return false;
  const today = new Date();
  const date = new Date(dateString);
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

function getDateClass(dateString) {
  if (!dateString) return '';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(dateString);
  date.setHours(0, 0, 0, 0);

  if (date < today) return 'overdue';
  if (date.getTime() === today.getTime()) return 'today';
  return '';
}

function formatDate(dateString) {
  if (!dateString) return '';

  const date = new Date(dateString);
  const today = new Date();

  if (isToday(dateString)) {
    return 'Hoy';
  }

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (
    date.getDate() === tomorrow.getDate() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getFullYear() === tomorrow.getFullYear()
  ) {
    return 'Mañana';
  }

  const options = { day: 'numeric', month: 'short' };
  return date.toLocaleDateString('es-ES', options);
}

function updateActiveNav() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.view === currentView && !currentProjectId && !currentFilterId && !currentTagId) {
      btn.classList.add('active');
    }
  });

  document.querySelectorAll('.project-item').forEach(item => {
    item.classList.remove('active');
  });

  document.querySelectorAll('.filter-item').forEach(item => {
    item.classList.remove('active');
  });
}

function updateCounts() {
  document.getElementById('today-count').textContent = getTodayTasks().length;
  document.getElementById('upcoming-count').textContent = getUpcomingTasks().length;
  document.getElementById('all-count').textContent = appData.tasks.filter(t => !t.completed).length;
}

function hideAllModals() {
  document.querySelectorAll('.modal').forEach(modal => {
    modal.style.display = 'none';
  });
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ==================== EXPONER FUNCIONES GLOBALES ====================
window.appData = appData;
window.deleteProject = deleteProject;
window.deleteFilter = deleteFilter;
window.deleteTag = deleteTag;
window.deleteTask = deleteTask;
window.editTask = editTask;
window.completeTask = completeTask;
window.toggleSubtask = toggleSubtask;
window.toggleTagSelection = toggleTagSelection;
window.goToTask = goToTask;
window.addSubtaskInput = addSubtaskInput;
