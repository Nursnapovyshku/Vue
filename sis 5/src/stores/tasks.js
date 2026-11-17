import { computed, ref, watch } from "vue";
import { defineStore } from "pinia";

export const TASK_STORAGE_KEY = "taskly.tasks.v1";

export const PROJECTS = [
  { id: "study", label: "Учёба", color: "#7c5ce7" },
  { id: "work", label: "Работа", color: "#4585ed" },
  { id: "personal", label: "Личное", color: "#e6a044" },
];

export const PRIORITIES = [
  { id: "high", label: "Высокий", color: "#e36a76" },
  { id: "medium", label: "Средний", color: "#dca142" },
  { id: "low", label: "Низкий", color: "#54a68a" },
];

export const STATUSES = [
  { id: "todo", label: "К выполнению", color: "#9299ac" },
  { id: "in-progress", label: "В работе", color: "#7c5ce7" },
  { id: "done", label: "Готово", color: "#54a68a" },
];

export function toDateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function relativeDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function createId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
}

export function validateTask(payload) {
  if (typeof payload.title !== "string" || !payload.title.trim()) {
    throw new Error("Введите название задачи.");
  }
  const title = payload.title.trim();
  if (title.length > 120)
    throw new Error("Название должно содержать не более 120 символов.");
  const description = payload.description ?? "";
  if (typeof description !== "string" || description.length > 2000) {
    throw new Error("Описание должно содержать не более 2000 символов.");
  }
  const project = payload.project ?? "study";
  const priority = payload.priority ?? "medium";
  const status = payload.status ?? "todo";
  if (!PROJECTS.some((item) => item.id === project))
    throw new Error("Выберите существующий проект.");
  if (!PRIORITIES.some((item) => item.id === priority))
    throw new Error("Выберите приоритет задачи.");
  if (!STATUSES.some((item) => item.id === status))
    throw new Error("Выберите статус задачи.");

  const dueDate = payload.dueDate || null;
  if (dueDate !== null) {
    if (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      throw new Error("Укажите корректную дату.");
    }
    const parsed = new Date(`${dueDate}T12:00:00`);
    if (!Number.isFinite(parsed.getTime()) || toDateKey(parsed) !== dueDate) {
      throw new Error("Укажите корректную дату.");
    }
  }
  return {
    title,
    description: description.trim(),
    project,
    priority,
    status,
    dueDate,
  };
}

function createDemoTasks() {
  const entries = [
    [
      "Подготовить проект SIS 5",
      "Собрать приложение на Vue 3, Pinia и Ant Design Vue.",
      "study",
      "high",
      "in-progress",
      0,
    ],
    [
      "Разобраться с composables",
      "Вынести повторяющуюся логику фильтров и формы в отдельные функции.",
      "study",
      "medium",
      "todo",
      0,
    ],
    [
      "Продумать интерфейс приложения",
      "Подготовить удобный список задач и представление в виде доски.",
      "work",
      "medium",
      "in-progress",
      1,
    ],
    [
      "Повторить Composition API",
      "Повторить ref, reactive, computed и watch перед занятием.",
      "study",
      "high",
      "todo",
      -1,
    ],
    [
      "Записаться на тренировку",
      "Выбрать удобное время на этой неделе.",
      "personal",
      "low",
      "todo",
      2,
    ],
    [
      "Обновить README проекта",
      "Добавить инструкции по установке и запуску приложения.",
      "work",
      "medium",
      "todo",
      3,
    ],
    [
      "Настроить Pinia store",
      "Создать единое хранилище задач и подключить его к приложению.",
      "study",
      "high",
      "done",
      -1,
    ],
    [
      "Составить план на неделю",
      "Распределить учебные и личные задачи по приоритетам.",
      "personal",
      "low",
      "done",
      0,
    ],
  ];
  return entries.map(
    ([title, description, project, priority, status, days], index) => ({
      id: `demo-${index + 1}`,
      title,
      description,
      project,
      priority,
      status,
      dueDate: relativeDate(days),
      createdAt: new Date(
        Date.now() - (entries.length - index) * 3600000,
      ).toISOString(),
    }),
  );
}

function readStoredTasks(raw) {
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.tasks))
    throw new Error("Неизвестный формат данных.");
  const ids = new Set();
  return data.tasks.map((task) => {
    if (!task || typeof task.id !== "string" || !task.id || ids.has(task.id))
      throw new Error("Некорректная задача.");
    if (
      typeof task.createdAt !== "string" ||
      !Number.isFinite(Date.parse(task.createdAt))
    )
      throw new Error("Некорректная дата создания.");
    ids.add(task.id);
    return { ...validateTask(task), id: task.id, createdAt: task.createdAt };
  });
}

export const useTaskStore = defineStore("tasks", () => {
  const tasks = ref(createDemoTasks());
  const storageError = ref("");
  let initialized = false;

  function persistTasks() {
    if (!initialized) return;
    try {
      globalThis.localStorage.setItem(
        TASK_STORAGE_KEY,
        JSON.stringify({ version: 1, tasks: tasks.value }),
      );
      storageError.value = "";
    } catch {
      storageError.value =
        "Не удалось сохранить задачи в браузере. Данные доступны до закрытия страницы.";
    }
  }

  watch(tasks, persistTasks, { deep: true, flush: "sync" });

  function initializeStorage() {
    if (initialized) return;
    try {
      const saved = globalThis.localStorage.getItem(TASK_STORAGE_KEY);
      if (saved !== null) tasks.value = readStoredTasks(saved);
      initialized = true;
      if (saved === null) persistTasks();
    } catch {
      initialized = true;
      storageError.value =
        "Не удалось загрузить сохранённые задачи. Показаны примеры; изменения будут сохранены, если браузер разрешит.";
    }
  }

  function addTask(payload) {
    const task = {
      ...validateTask(payload),
      id: createId(),
      createdAt: new Date().toISOString(),
    };
    tasks.value.push(task);
    return task;
  }

  function updateTask(id, payload) {
    const index = tasks.value.findIndex((task) => task.id === id);
    if (index === -1) throw new Error("Задача не найдена.");
    const current = tasks.value[index];
    const updated = {
      ...validateTask({ ...current, ...payload }),
      id: current.id,
      createdAt: current.createdAt,
    };
    tasks.value[index] = updated;
    return updated;
  }

  function deleteTask(id) {
    const index = tasks.value.findIndex((task) => task.id === id);
    if (index === -1) return false;
    tasks.value.splice(index, 1);
    return true;
  }

  function setStatus(id, status) {
    return updateTask(id, { status });
  }

  function restoreDemoTasks() {
    tasks.value = createDemoTasks();
  }

  const stats = computed(() => {
    const today = toDateKey();
    return {
      total: tasks.value.length,
      active: tasks.value.filter((task) => task.status !== "done").length,
      completed: tasks.value.filter((task) => task.status === "done").length,
      overdue: tasks.value.filter(
        (task) =>
          task.status !== "done" && task.dueDate && task.dueDate < today,
      ).length,
    };
  });

  const projectCounts = computed(() =>
    Object.fromEntries(
      PROJECTS.map((project) => [
        project.id,
        tasks.value.filter(
          (task) => task.project === project.id && task.status !== "done",
        ).length,
      ]),
    ),
  );

  return {
    tasks,
    stats,
    projectCounts,
    storageError,
    initializeStorage,
    addTask,
    updateTask,
    deleteTask,
    setStatus,
    restoreDemoTasks,
  };
});
