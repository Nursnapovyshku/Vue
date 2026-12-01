import { createRouter, createWebHashHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";
import LoginView from "../views/LoginView.vue";
import TasksView from "../views/TasksView.vue";

// SIS 6: страница входа и защищённый маршрут менеджера задач SIS 5.
export function createAppRouter(pinia, history = createWebHashHistory()) {
  const router = createRouter({
    history,
    routes: [
      { path: "/", redirect: "/tasks" },
      { path: "/login", name: "login", component: LoginView },
      {
        path: "/tasks",
        name: "tasks",
        component: TasksView,
        meta: { requiresAuth: true },
      },
      { path: "/:pathMatch(.*)*", redirect: "/tasks" },
    ],
  });

  // Guard выполняется перед каждым переходом между страницами.
  router.beforeEach(async (to) => {
    const auth = useAuthStore(pinia);

    if (to.meta.requiresAuth && !(await auth.checkAuth())) {
      return "/login";
    }

    if (to.name === "login" && auth.isAuthenticated) {
      return "/tasks";
    }
  });

  return router;
}
