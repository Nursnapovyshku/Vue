import { defineStore } from "pinia";

// SIS 6: хранилище авторизации, токен и действия входа/выхода.
export const AUTH_STORAGE_KEY = "taskly.auth.token";
const AUTH_API = "https://dummyjson.com/auth";

export const useAuthStore = defineStore("auth", {
  // При перезагрузке восстанавливаем ранее сохранённый токен.
  state: () => ({
    token: localStorage.getItem(AUTH_STORAGE_KEY) || "",
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
  },

  actions: {
    async login(username, password) {
      // Учебный API проверяет логин и пароль и возвращает настоящий токен.
      let response;
      try {
        response = await fetch(`${AUTH_API}/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: username.trim(), password }),
        });
      } catch {
        throw new Error(
          "Не удалось подключиться. Проверьте интернет и попробуйте снова.",
        );
      }

      if (!response.ok) {
        throw new Error(
          response.status === 400 || response.status === 401
            ? "Неверный логин или пароль."
            : "Сервис входа недоступен. Попробуйте позже.",
        );
      }

      const data = await response.json();
      if (!data.accessToken || typeof data.accessToken !== "string") {
        throw new Error("Сервис не вернул токен. Попробуйте снова.");
      }

      // Пароль не сохраняем. В браузере остаётся только токен.
      localStorage.setItem(AUTH_STORAGE_KEY, data.accessToken);
      this.token = data.accessToken;
    },

    async checkAuth() {
      if (!this.token) return false;

      // Перед открытием задач проверяем токен на сервере.
      try {
        const response = await fetch(`${AUTH_API}/me`, {
          headers: { Authorization: `Bearer ${this.token}` },
        });
        if (response.ok) return true;
      } catch {
        // Если сеанс не удалось проверить, потребуется войти снова.
      }

      this.logout();
      return false;
    },

    logout() {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      this.token = "";
    },
  },
});
