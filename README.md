# 📋 Mi Organizador de Tareas v2.0 - Guía Completa

Aplicación de escritorio profesional para organizar tu trabajo y vida personal con todas las características avanzadas.

## ✨ Características Completas Implementadas

### ✅ Funcionalidades Base
- **Gestión de Proyectos**: Hasta 500 proyectos con colores personalizados
- **Añadir Rápido**: Acceso rápido para crear tareas (Ctrl+N)
- **Prioridades**: 4 niveles de prioridad visual (P1-P4)
- **Fechas Límite**: Asigna fechas y horas específicas
- **Duración de Tareas**: Define tiempo estimado en minutos
- **Vistas Múltiples**: Hoy, Próximas, Todas, por Proyecto, por Etiqueta
- **Filtros Personalizados**: Crea filtros avanzados ilimitados

### 🆕 Nuevas Características Avanzadas

#### 1. 📝 Sistema de Subtareas
- Añade múltiples subtareas a cada tarea principal
- Marca subtareas completadas independientemente
- Visualiza progreso de subtareas (ej: ☑️ 2/5)

#### 2. 🏷️ Sistema de Etiquetas
- Crea etiquetas personalizadas con colores
- Asigna múltiples etiquetas por tarea
- Filtra tareas por etiqueta
- Visualización colorida de etiquetas en tareas

#### 3. 📅 Vista de Calendario Real
- Calendario mensual completo
- Visualiza todas las tareas por fecha
- Navega entre meses
- Click en día para crear tarea con fecha
- Click en tarea del calendario para editarla
- Código de color por prioridad

#### 4. 🌙 Modo Oscuro
- Tema oscuro completo
- Cambio con un click (Ctrl+T)
- Se guarda la preferencia
- Diseño profesional en ambos temas

#### 5. 📊 Estadísticas y Gráficos
- Panel completo de estadísticas
- Gráficos interactivos con Chart.js:
  - Tareas por prioridad (gráfico de dona)
  - Tareas por proyecto (gráfico de barras)
  - Tareas completadas últimos 7 días (línea temporal)
- Métricas clave: completadas, pendientes, tasa de completitud

#### 6. 📤 Exportación de Datos
- Exporta a múltiples formatos:
  - **JSON**: Formato completo con toda la estructura
  - **CSV**: Compatible con Excel/Google Sheets
  - **TXT**: Texto plano simple
- Diálogo nativo para guardar archivo

#### 7. 🔔 Recordatorios del Sistema
- Notificaciones nativas del sistema operativo
- Configurables por tarea
- Recordatorio 15 minutos antes
- Funciona incluso con app en segundo plano

#### 8. 🔍 Búsqueda Global
- Búsqueda instantánea (Ctrl+K)
- Busca en nombres, descripciones, proyectos
- Resultados en tiempo real
- Click para ir directamente a la tarea

#### 9. ⌨️ Atajos de Teclado Avanzados
- **Ctrl+K**: Abrir búsqueda global
- **Ctrl+N**: Nueva tarea
- **Ctrl+P**: Nuevo proyecto
- **Ctrl+T**: Cambiar tema
- **Ctrl+E**: Ver estadísticas
- **Ctrl+S**: Sincronizar ahora
- **Escape**: Cerrar modales/formularios
- **Enter**: Guardar tarea rápidamente

#### 10. ☁️ Sincronización en la Nube
- Backend completo con Node.js + Express + MongoDB
- Sistema de autenticación seguro (JWT)
- Registro e inicio de sesión
- Sincronización automática cada 5 minutos
- Sincronización manual (Ctrl+S)
- Datos accesibles desde cualquier dispositivo

## 🚀 Instalación Completa

### Requisitos Previos

- [Node.js](https://nodejs.org/) v16 o superior
- [MongoDB](https://www.mongodb.com/) (local o Atlas)
- npm (incluido con Node.js)

### Paso 1: Configurar el Proyecto

```bash
# Crear carpeta del proyecto
mkdir mi-organizador-tareas
cd mi-organizador-tareas

# Crear carpeta del servidor
mkdir server
```

### Paso 2: Copiar Archivos

Copia todos los archivos en sus ubicaciones correctas:

**Raíz del proyecto:**
- `package.json`
- `main.js`
- `preload.js`
- `index.html`
- `styles.css`
- `calendar.css`
- `calendar-lib.js`
- `sync.js`
- `app.js` (combina las 3 partes en un solo archivo)

**Carpeta `server/`:**
- `server.js`
- `.env`

### Paso 3: Instalar Dependencias

```bash
# Instalar dependencias del cliente
npm install

# Instalar dependencias del servidor (si vas a usar sincronización)
cd server
npm install express mongoose cors dotenv bcryptjs jsonwebtoken
cd ..
```

### Paso 4: Configurar MongoDB

#### Opción A: MongoDB Local

1. Instala MongoDB desde [mongodb.com](https://www.mongodb.com/try/download/community)
2. Inicia el servicio MongoDB
3. El archivo `.env` ya está configurado para localhost

#### Opción B: MongoDB Atlas (Nube - Recomendado)

1. Crea cuenta gratis en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Crea un cluster gratuito
3. Obtén tu connection string
4. Edita `server/.env`:

```env
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/organizador-tareas?retryWrites=true&w=majority
```

### Paso 5: Iniciar la Aplicación

#### Solo Cliente (sin sincronización):

```bash
npm start
```

#### Cliente + Servidor (con sincronización):

Terminal 1 - Servidor:
```bash
cd server
npm start
# O para desarrollo con auto-reload:
npm run dev
```

Terminal 2 - Cliente:
```bash
npm start
```

## 📖 Guía de Uso

### Crear Tareas Completas

1. Click en **"Añadir tarea"** o presiona **Ctrl+N**
2. Completa los campos:
   - **Nombre**: Título de la tarea
   - **Descripción**: Detalles opcionales
   - **Fecha y Hora**: Cuándo vence
   - **Prioridad**: P1 (urgente) a P4 (baja)
   - **Proyecto**: Asigna a un proyecto
   - **Duración**: Minutos estimados
   - **Etiquetas**: Añade una o varias etiquetas
   - **Recordatorio**: Activa notificación
   - **Subtareas**: Añade pasos específicos

3. Click en **"Añadir tarea"** o presiona **Enter**

### Usar Subtareas

1. En el formulario de tarea, click en **"+ Añadir subtarea"**
2. Escribe el nombre de cada subtarea
3. Añade todas las necesarias
4. Al guardar, las subtareas se crean con la tarea
5. En la vista de tareas, marca subtareas completadas individualmente

### Trabajar con Etiquetas

1. Crea etiquetas: Click en **+** junto a "ETIQUETAS"
2. Asigna etiquetas al crear/editar tareas
3. Filtra tareas por etiqueta haciendo click en la etiqueta en la barra lateral
4. Las etiquetas se muestran con colores en cada tarea

### Vista de Calendario

1. Click en **"Calendario"** en la barra lateral
2. Navega entre meses con las flechas
3. Ve todas tus tareas organizadas por fecha
4. Click en un día vacío para crear tarea en esa fecha
5. Click en una tarea del calendario para editarla

### Búsqueda Rápida

1. Presiona **Ctrl+K** o click en la barra de búsqueda
2. Escribe cualquier término
3. Busca en: nombres, descripciones, proyectos, etiquetas
4. Click en resultado para ir a esa tarea

### Ver Estadísticas

1. Presiona **Ctrl+E** o click en el botón **📊**
2. Ve tus métricas de productividad
3. Analiza gráficos interactivos
4. Identifica áreas de mejora

### Exportar Datos

1. Click en **"📤 Exportar"**
2. Selecciona formato: JSON, CSV o TXT
3. Elige ubicación para guardar
4. Usa el archivo exportado como backup o para análisis

### Sincronización en la Nube

1. Click en **⚙️ Configuración**
2. En "Sincronización en la Nube", click en **"Iniciar sesión"**
3. Regístrate con email y contraseña
4. Tus datos se sincronizan automáticamente
5. Accede desde cualquier dispositivo con las mismas credenciales

## 🎨 Personalización

### Cambiar entre Tema Claro/Oscuro

- Click en 🌙/☀️ en la barra superior
- O presiona **Ctrl+T**
- Se guarda automáticamente tu preferencia

### Colores de Proyectos y Etiquetas

- 8 colores predefinidos al crear proyectos/etiquetas
- Identifica visualmente diferentes áreas de trabajo

## 🔧 Solución de Problemas

### La aplicación no inicia

```bash
# Verificar versión de Node
node --version  # Debe ser v16+

# Reinstalar dependencias
rm -rf node_modules package-lock.json
npm install
```

### Error de conexión con MongoDB

```bash
# Verificar que MongoDB esté corriendo (local)
mongod --version

# O verifica tu string de conexión en .env
```

### No se guardan los datos

- Verifica permisos de escritura en la carpeta de datos
- Abre DevTools (descomenta línea en main.js) para ver errores
- Los datos se guardan en:
  - Windows: `%APPDATA%/mi-organizador-tareas/`
  - macOS: `~/Library/Application Support/mi-organizador-tareas/`
  - Linux: `~/.config/mi-organizador-tareas/`

### Las notificaciones no funcionan

- Verifica que estén habilitadas en Configuración
- En Windows: Verifica permisos en Configuración del sistema
- En macOS: System Preferences > Notifications
- En Linux: Instala `libnotify` si no está instalado

### Error al sincronizar

```bash
# Verificar que el servidor esté corriendo
curl http://localhost:3000/api/health

# Revisar logs del servidor
cd server
npm start
# Ver errores en consola
```

### Los gráficos no se muestran

- Verifica conexión a internet (Chart.js se carga desde CDN)
- Abre DevTools para ver errores de consola
- Intenta refrescar la ventana (Ctrl+R)

## 📁 Estructura de Archivos

```
mi-organizador-tareas/
├── package.json              # Configuración y dependencias
├── main.js                   # Proceso principal Electron
├── preload.js                # Puente seguro IPC
├── index.html                # Estructura HTML
├── styles.css                # Estilos generales
├── calendar.css              # Estilos del calendario
├── calendar-lib.js           # Librería de calendario
├── sync.js                   # Módulo de sincronización
├── app.js                    # Lógica principal (combinar 3 partes)
├── icon.png                  # Icono de la app (opcional)
├── .gitignore               # Ignorar archivos en Git
├── README-V2.md             # Este archivo
└── server/                   # Backend (opcional)
    ├── server.js            # API REST
    ├── .env                 # Configuración del servidor
    └── package.json         # Dependencias del servidor
```

## 🔐 Seguridad

- **Contraseñas**: Hasheadas con bcrypt
- **Tokens**: JWT con expiración de 30 días
- **Datos**: Almacenados localmente de forma segura
- **API**: CORS configurado correctamente
- **Electron**: contextIsolation habilitado

## 🌐 API del Servidor

### Endpoints Disponibles

#### Autenticación

```http
POST /api/auth/register
Body: { email, password, name }

POST /api/auth/login
Body: { email, password }

GET /api/auth/verify
Headers: { Authorization: Bearer <token> }
```

#### Sincronización

```http
GET /api/sync/data
Headers: { Authorization: Bearer <token> }

POST /api/sync/data
Headers: { Authorization: Bearer <token> }
Body: { projects, tasks, filters, tags, settings }
```

#### Utilidades

```http
GET /api/health
GET /api/stats
```

## 📊 Formato de Datos

### Tarea Completa

```json
{
  "id": "unique-id",
  "name": "Nombre de la tarea",
  "description": "Descripción detallada",
  "dueDate": "2025-09-30",
  "reminderTime": "14:30",
  "reminder": true,
  "reminded": false,
  "priority": 1,
  "projectId": "project-id",
  "duration": 60,
  "tags": ["tag-id-1", "tag-id-2"],
  "subtasks": [
    { "id": "sub-1", "name": "Subtarea 1", "completed": false },
    { "id": "sub-2", "name": "Subtarea 2", "completed": true }
  ],
  "completed": false,
  "createdAt": "2025-09-29T10:00:00Z",
  "completedAt": null
}
```

## 🚢 Distribución

### Compilar para Producción

1. Instala electron-builder:

```bash
npm install --save-dev electron-builder
```

2. Añade a `package.json`:

```json
{
  "scripts": {
    "build": "electron-builder",
    "build:win": "electron-builder --win",
    "build:mac": "electron-builder --mac",
    "build:linux": "electron-builder --linux"
  },
  "build": {
    "appId": "com.tuempresa.organizador",
    "productName": "Mi Organizador",
    "directories": {
      "output": "dist"
    },
    "files": [
      "**/*",
      "!server/**/*"
    ],
    "win": {
      "target": ["nsis"],
      "icon": "icon.png"
    },
    "mac": {
      "target": ["dmg"],
      "icon": "icon.png"
    },
    "linux": {
      "target": ["AppImage"],
      "icon": "icon.png"
    }
  }
}
```

3. Compila:

```bash
npm run build        # Compila para tu SO
npm run build:win    # Solo Windows
npm run build:mac    # Solo macOS
npm run build:linux  # Solo Linux
```

4. Encuentra los instaladores en la carpeta `dist/`

## 💡 Consejos de Productividad

1. **Usa prioridades sabiamente**: P1 solo para lo urgente
2. **Agrupa por proyectos**: Mantén contexto similar junto
3. **Etiquetas para contexto**: `@oficina`, `@casa`, `@llamadas`
4. **Revisa estadísticas**: Identifica patrones semanales
5. **Sincroniza regularmente**: Accede desde cualquier lugar
6. **Duración realista**: Ayuda a planificar el día
7. **Subtareas para claridad**: Descompón tareas grandes
8. **Calendario para visión general**: Planifica la semana
9. **Búsqueda para encontrar**: No pierdas tiempo navegando
10. **Atajos de teclado**: Trabaja más rápido

## 🎯 Próximas Mejoras Posibles

- [ ] Plantillas de tareas recurrentes
- [ ] Modo Pomodoro integrado
- [ ] Integración con Google Calendar
- [ ] Integración con Gmail
- [ ] Modo offline avanzado con conflictos
- [ ] Colaboración en proyectos
- [ ] Comentarios en tareas
- [ ] Archivos adjuntos
- [ ] Temas personalizados
- [ ] Widgets de escritorio
- [ ] Aplicación móvil (React Native)
- [ ] Integración con Slack/Discord

## 📄 Licencia

MIT License - Úsalo como quieras

## 🤝 Contribuir

Este es tu proyecto personal, pero si decides compartirlo:

1. Fork el repositorio
2. Crea una rama: `git checkout -b nueva-caracteristica`
3. Commit: `git commit -m 'Añade nueva característica'`
4. Push: `git push origin nueva-caracteristica`
5. Abre un Pull Request

## 📞 Soporte

- Revisa este README primero
- Verifica la consola de DevTools para errores
- Revisa logs del servidor si usas sincronización
- Busca en StackOverflow para problemas comunes

---

**¡Disfruta organizando tu vida de forma profesional! 🚀**

Creado con ❤️ usando Electron, Node.js, Express, MongoDB y Chart.js