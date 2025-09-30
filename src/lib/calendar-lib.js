// Librería simple de calendario personalizada
class SimpleCalendar {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId);
    this.currentDate = new Date();
    this.tasks = options.tasks || [];
    this.onDateClick = options.onDateClick || (() => {});
    this.onTaskClick = options.onTaskClick || (() => {});
    this.monthNames = [
      'Enero',
      'Febrero',
      'Marzo',
      'Abril',
      'Mayo',
      'Junio',
      'Julio',
      'Agosto',
      'Septiembre',
      'Octubre',
      'Noviembre',
      'Diciembre',
    ];
    this.dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  }

  render() {
    if (!this.container) return;

    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const html = `
            <div class="calendar-header">
                <div class="calendar-title">
                    ${this.monthNames[month]} ${year}
                </div>
                <div class="calendar-nav">
                    <button id="cal-prev-month">← Anterior</button>
                    <button id="cal-today">Hoy</button>
                    <button id="cal-next-month">Siguiente →</button>
                </div>
            </div>
            <div class="calendar-grid">
                ${this.renderDayHeaders()}
                ${this.renderDays()}
            </div>
        `;

    this.container.innerHTML = html;
    this.attachEventListeners();
  }

  renderDayHeaders() {
    return this.dayNames.map(day => `<div class="calendar-day-header">${day}</div>`).join('');
  }

  renderDays() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const prevLastDay = new Date(year, month, 0);

    const firstDayOfWeek = firstDay.getDay();
    const lastDate = lastDay.getDate();
    const prevLastDate = prevLastDay.getDate();

    let html = '';

    // Días del mes anterior
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const day = prevLastDate - i;
      html += this.renderDay(day, true, false);
    }

    // Días del mes actual
    for (let day = 1; day <= lastDate; day++) {
      const date = new Date(year, month, day);
      const isToday = this.isToday(date);
      html += this.renderDay(day, false, isToday, date);
    }

    // Días del mes siguiente
    const totalCells = html.split('calendar-day').length - 1;
    const remainingCells = 42 - totalCells; // 6 semanas
    for (let day = 1; day <= remainingCells; day++) {
      html += this.renderDay(day, true, false);
    }

    return html;
  }

  renderDay(day, isOtherMonth, isToday, date = null) {
    const classes = ['calendar-day'];
    if (isOtherMonth) classes.push('other-month');
    if (isToday) classes.push('today');

    let tasksHtml = '';
    if (date && !isOtherMonth) {
      const dayTasks = this.getTasksForDate(date);
      const visibleTasks = dayTasks.slice(0, 3);
      const moreTasks = dayTasks.length - visibleTasks.length;

      tasksHtml = `
                <div class="calendar-tasks">
                    ${visibleTasks
                      .map(
                        task => `
                        <div class="calendar-task priority-${task.priority}" 
                             data-task-id="${task.id}"
                             title="${this.escapeHtml(task.name)}">
                            ${this.escapeHtml(this.truncate(task.name, 20))}
                        </div>
                    `
                      )
                      .join('')}
                    ${moreTasks > 0 ? `<div class="calendar-task-more">+${moreTasks} más</div>` : ''}
                </div>
            `;
    }

    const dateStr = date ? date.toISOString().split('T')[0] : '';

    return `
            <div class="${classes.join(' ')}" data-date="${dateStr}">
                <div class="calendar-day-number">${day}</div>
                ${tasksHtml}
            </div>
        `;
  }

  getTasksForDate(date) {
    const dateStr = date.toISOString().split('T')[0];
    return this.tasks.filter(task => {
      if (!task.dueDate) return false;
      const taskDate = task.dueDate.split('T')[0];
      return taskDate === dateStr && !task.completed;
    });
  }

  isToday(date) {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  }

  attachEventListeners() {
    // Navegación
    document.getElementById('cal-prev-month')?.addEventListener('click', () => {
      this.currentDate.setMonth(this.currentDate.getMonth() - 1);
      this.render();
    });

    document.getElementById('cal-next-month')?.addEventListener('click', () => {
      this.currentDate.setMonth(this.currentDate.getMonth() + 1);
      this.render();
    });

    document.getElementById('cal-today')?.addEventListener('click', () => {
      this.currentDate = new Date();
      this.render();
    });

    // Click en días
    this.container.querySelectorAll('.calendar-day').forEach(day => {
      day.addEventListener('click', e => {
        if (!e.target.classList.contains('calendar-task')) {
          const date = day.dataset.date;
          if (date) {
            this.onDateClick(date);
          }
        }
      });
    });

    // Click en tareas
    this.container.querySelectorAll('.calendar-task').forEach(taskEl => {
      taskEl.addEventListener('click', e => {
        e.stopPropagation();
        const taskId = taskEl.dataset.taskId;
        if (taskId) {
          this.onTaskClick(taskId);
        }
      });
    });
  }

  updateTasks(tasks) {
    this.tasks = tasks;
    this.render();
  }

  goToDate(date) {
    this.currentDate = new Date(date);
    this.render();
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  truncate(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }
}

// Exportar para uso global
window.SimpleCalendar = SimpleCalendar;
