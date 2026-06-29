// Módulo de sincronización con la nube
const DEFAULT_API_URL = 'https://todoist-clone-backend.vercel.app/api';

const SyncManager = {
  apiUrl: DEFAULT_API_URL,
  token: null,
  user: null,
  syncInterval: null,

  // Inicializar — acepta apiUrl opcional para sobreescribir el valor por defecto
  async init(apiUrl) {
    if (apiUrl) {
      this.apiUrl = apiUrl;
    }
    this.token = localStorage.getItem('sync_token');
    const userStr = localStorage.getItem('sync_user');

    if (userStr) {
      try {
        this.user = JSON.parse(userStr);
      } catch (e) {
        console.error('Error parsing user data');
      }
    }

    if (this.token) {
      const isValid = await this.verifyToken();
      if (isValid) {
        this.startAutoSync();
        return true;
      } else {
        this.logout();
      }
    }
    return false;
  },

  // Verificar token
  async verifyToken() {
    try {
      const response = await fetch(`${this.apiUrl}/auth/verify`, {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });
      return response.ok;
    } catch (error) {
      console.error('Error verifying token:', error);
      return false;
    }
  },

  // Registrar usuario
  async register(email, password, name) {
    try {
      const response = await fetch(`${this.apiUrl}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, name }),
      });

      const data = await response.json();

      if (response.ok) {
        this.token = data.token;
        this.user = data.user;
        localStorage.setItem('sync_token', this.token);
        localStorage.setItem('sync_user', JSON.stringify(this.user));
        this.startAutoSync();
        return { success: true, user: this.user };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Error registering:', error);
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  // Iniciar sesión
  async login(email, password) {
    try {
      const response = await fetch(`${this.apiUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        this.token = data.token;
        this.user = data.user;
        localStorage.setItem('sync_token', this.token);
        localStorage.setItem('sync_user', JSON.stringify(this.user));
        this.startAutoSync();
        return { success: true, user: this.user };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      console.error('Error logging in:', error);
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  // Cerrar sesión
  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('sync_token');
    localStorage.removeItem('sync_user');
    this.stopAutoSync();
  },

  // Sincronizar datos
  async syncData(data) {
    if (!this.token) {
      return { success: false, error: 'No autenticado' };
    }

    try {
      const response = await fetch(`${this.apiUrl}/sync/data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        return { success: true, data: result };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error syncing data:', error);
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  // Obtener datos del servidor
  async fetchData() {
    if (!this.token) {
      return { success: false, error: 'No autenticado' };
    }

    try {
      const response = await fetch(`${this.apiUrl}/sync/data`, {
        headers: {
          Authorization: `Bearer ${this.token}`,
        },
      });

      const result = await response.json();

      if (response.ok) {
        return { success: true, data: result.data };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      return { success: false, error: 'Error de conexión con el servidor' };
    }
  },

  // Iniciar sincronización automática
  startAutoSync() {
    this.stopAutoSync();
    // Sincronizar cada 5 minutos
    this.syncInterval = setInterval(
      () => {
        this.autoSync();
      },
      5 * 60 * 1000
    );
  },

  // Detener sincronización automática
  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  },

  // Sincronización automática
  async autoSync() {
    if (window.appData) {
      await this.syncData(window.appData);
    }
  },

  // Obtener estado
  isAuthenticated() {
    return !!this.token;
  },

  getUser() {
    return this.user;
  },
};

// Exportar para uso global
window.SyncManager = SyncManager;
