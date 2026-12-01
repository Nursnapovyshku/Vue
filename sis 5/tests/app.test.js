// @vitest-environment happy-dom

import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { createApp, h, nextTick } from "vue";
import { createPinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import ruRU from "ant-design-vue/es/locale/ru_RU";
import {
  Alert,
  Button,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Dropdown,
  Form,
  Input,
  Menu,
  Modal,
  Popconfirm,
  Progress,
  Select,
  message,
} from "ant-design-vue";
import TasksView from "../src/views/TasksView.vue";
import App from "../src/App.vue";
import { createAppRouter } from "../src/router";
import { AUTH_STORAGE_KEY } from "../src/stores/auth";
import { TASK_STORAGE_KEY } from "../src/stores/tasks";

const mounted = [];
const components = [
  Alert,
  Button,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Dropdown,
  Form,
  Input,
  Menu,
  Modal,
  Popconfirm,
  Progress,
  Select,
];

beforeAll(() => {
  window.matchMedia = vi.fn((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
  }));
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
});

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  mounted.splice(0).forEach((application) => application.unmount());
  message.destroy();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

function example(id, overrides = {}) {
  return {
    id,
    title: `Задача ${id}`,
    description: "",
    project: "study",
    priority: "medium",
    status: "todo",
    dueDate: null,
    createdAt: "2026-11-17T08:00:00.000Z",
    ...overrides,
  };
}

function mountApp(tasks) {
  if (tasks)
    localStorage.setItem(
      TASK_STORAGE_KEY,
      JSON.stringify({ version: 1, tasks }),
    );
  const host = document.createElement("div");
  document.body.append(host);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: "/:pathMatch(.*)*", component: { render: () => null } }],
  });
  const app = createApp({
    render: () => h(ConfigProvider, { locale: ruRU }, () => h(TasksView)),
  })
    .use(createPinia())
    .use(router);
  components.forEach((component) => app.use(component));
  app.mount(host);
  const application = {
    root: host,
    unmount() {
      app.unmount();
      host.remove();
    },
  };
  mounted.push(application);
  return application;
}

async function mountAuthApp() {
  const pinia = createPinia();
  const router = createAppRouter(pinia, createMemoryHistory());
  await router.push("/tasks");
  const host = document.createElement("div");
  document.body.append(host);
  const app = createApp(App).use(pinia).use(router);
  components.forEach((component) => app.use(component));
  app.mount(host);
  const application = {
    root: host,
    router,
    unmount() {
      app.unmount();
      host.remove();
    },
  };
  mounted.push(application);
  await flushPromises();
  return application;
}

async function flushPromises() {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

async function click(element) {
  expect(element).toBeDefined();
  expect(element).not.toBeNull();
  element.click();
  await flushPromises();
}

function findByText(container, selector, text) {
  return [...container.querySelectorAll(selector)].find((element) =>
    element.textContent.includes(text),
  );
}

function dialog() {
  const element = document.querySelector(".ant-modal");
  expect(
    element,
    "The real Ant Design dialog should be mounted in its portal",
  ).not.toBeNull();
  return element;
}

async function clickButton(container, label) {
  const button = [...container.querySelectorAll("button")].find(
    (item) => item.textContent.trim() === label,
  );
  expect(button, `Button «${label}» should be available`).toBeDefined();
  button.click();
  await flushPromises();
}

async function typeInto(input, value) {
  expect(input).not.toBeNull();
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

describe("Taskly application with Ant Design Vue", () => {
  it("shows a login error, opens tasks after successful sign-in and protects them again after logout", async () => {
    localStorage.setItem(
      TASK_STORAGE_KEY,
      JSON.stringify({ version: 1, tasks: [example("saved")] }),
    );
    fetch
      .mockResolvedValueOnce({ ok: false, status: 400 })
      .mockResolvedValue({
        ok: true,
        json: async () => ({ accessToken: "server-token" }),
      });
    const { root, router } = await mountAuthApp();
    expect(router.currentRoute.value.path).toBe("/login");
    expect(root.querySelector(".workspace")).toBeNull();

    await typeInto(root.querySelector('input[autocomplete="username"]'), "emilys");
    await typeInto(root.querySelector('input[autocomplete="current-password"]'), "wrong-password");
    await click(root.querySelector('button[type="submit"]'));
    await vi.waitFor(() =>
      expect(root.querySelector(".login-error")?.textContent).toContain(
        "Неверный логин или пароль.",
      ),
    );
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();

    await typeInto(root.querySelector('input[autocomplete="current-password"]'), "emilyspass");
    await click(root.querySelector('button[type="submit"]'));
    await vi.waitFor(() =>
      expect(root.querySelector(".task-title")?.textContent).toBe("Задача saved"),
    );
    expect(router.currentRoute.value.path).toBe("/tasks");
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe("server-token");

    await click(root.querySelector(".logout-button"));
    await vi.waitFor(() => expect(root.querySelector("#login-title")).not.toBeNull());
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)).tasks).toHaveLength(1);
    await router.push("/tasks");
    expect(router.currentRoute.value.path).toBe("/login");
  });

  it("validates a real create dialog, saves the entered task and restores it after remounting", async () => {
    const application = mountApp([]);
    const root = application.root;
    expect(root.querySelector(".empty-state")).not.toBeNull();
    await click(root.querySelector(".create-button"));
    expect(dialog().textContent).toContain("Новая задача");

    await clickButton(dialog(), "Создать задачу");
    await vi.waitFor(() =>
      expect(
        dialog().querySelector(".ant-form-item-explain-error")?.textContent,
      ).toContain("Введите название задачи."),
    );
    expect(root.querySelectorAll(".task-item")).toHaveLength(0);

    await typeInto(
      dialog().querySelector('input[placeholder="Что нужно сделать?"]'),
      "Проверить готовый проект",
    );
    await typeInto(
      dialog().querySelector("textarea"),
      "Запустить приложение и проверить сохранение",
    );
    await clickButton(dialog(), "Создать задачу");
    await vi.waitFor(() =>
      expect(root.querySelectorAll(".task-item")).toHaveLength(1),
    );
    expect(root.querySelector(".task-title").textContent).toBe(
      "Проверить готовый проект",
    );
    expect(root.querySelector(".task-description").textContent).toBe(
      "Запустить приложение и проверить сохранение",
    );
    expect(
      JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)).tasks,
    ).toHaveLength(1);

    application.unmount();
    mounted.splice(mounted.indexOf(application), 1);
    const restored = mountApp();
    await flushPromises();
    expect(restored.root.querySelector(".task-title").textContent).toBe(
      "Проверить готовый проект",
    );
    expect(restored.root.querySelector(".empty-state")).toBeNull();
  });

  it("discards cancelled edits and moves a completed task to the done column and completed section", async () => {
    const { root } = mountApp([
      example("one", { title: "Подготовить защиту проекта" }),
      example("two", { title: "Прочитать задание", status: "done" }),
    ]);
    await click(findByText(root, ".task-title-button", "Подготовить защиту"));
    await typeInto(
      dialog().querySelector('input[placeholder="Что нужно сделать?"]'),
      "Несохранённый черновик",
    );
    await clickButton(dialog(), "Отмена");
    expect(root.textContent).toContain("Подготовить защиту проекта");
    expect(
      findByText(root, ".task-title", "Несохранённый черновик"),
    ).toBeUndefined();

    await click(findByText(root, ".view-switch button", "Доска"));
    expect(root.querySelector(".task-list")).toBeNull();
    expect(root.querySelectorAll(".board-column")).toHaveLength(3);
    const card = findByText(root, ".task-item", "Подготовить защиту проекта");
    await click(card.querySelector('input[type="checkbox"]'));
    const doneColumn = [...root.querySelectorAll(".board-column")].find(
      (item) => item.querySelector("h3").textContent.includes("Готово"),
    );
    expect(doneColumn.querySelectorAll(".task-item")).toHaveLength(2);
    expect(
      JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)).tasks.find(
        (task) => task.id === "one",
      ).status,
    ).toBe("done");

    await click(findByText(root, ".nav-item", "Выполненные"));
    await click(findByText(root, ".view-switch button", "Список"));
    expect(root.querySelectorAll(".task-item")).toHaveLength(2);
    expect(
      [...root.querySelectorAll(".task-item")].every((item) =>
        item.classList.contains("is-done"),
      ),
    ).toBe(true);
  });

  it("combines a project, search text and a real Ant Design priority selector, then resets filters", async () => {
    const { root } = mountApp([
      example("one", { title: "Изучить Pinia", priority: "high" }),
      example("two", { title: "Повторить Pinia", priority: "low" }),
      example("three", { title: "Изучить Vue", priority: "high" }),
      example("four", {
        title: "Изучить Pinia на работе",
        priority: "high",
        project: "work",
      }),
    ]);
    await click(findByText(root, ".project-item", "Учёба"));
    await typeInto(
      root.querySelector('input[aria-label="Поиск задач"]'),
      "Pinia",
    );
    expect(root.querySelectorAll(".task-item")).toHaveLength(2);

    root
      .querySelector(".priority-filter .ant-select-selector")
      .dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await flushPromises();
    const highPriority = [
      ...document.querySelectorAll(".ant-select-item-option"),
    ].find((item) => item.textContent.trim() === "Высокий");
    expect(highPriority).toBeDefined();
    highPriority.click();
    await flushPromises();
    expect(root.querySelectorAll(".task-item")).toHaveLength(1);
    expect(root.querySelector(".task-title").textContent).toBe("Изучить Pinia");
    expect(root.querySelector(".filter-summary").textContent).toContain("2");

    await click(root.querySelector(".filter-summary button"));
    expect(root.querySelectorAll(".task-item")).toHaveLength(3);
    expect(root.querySelector("#task-section-title").textContent).toContain(
      "Учёба",
    );
    expect(root.querySelector(".filter-summary")).toBeNull();
  });
});
