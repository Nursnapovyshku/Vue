import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { TASK_STORAGE_KEY, useTaskStore } from "../src/stores/tasks";
import { useTaskFilters } from "../src/composables/useTaskFilters";
import { useTaskForm } from "../src/composables/useTaskForm";

function storageMock() {
  const data = new Map();
  return {
    getItem: vi.fn((key) => data.get(key) ?? null),
    setItem: vi.fn((key, value) => data.set(key, String(value))),
  };
}

function createStoreWith(tasks) {
  localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify({ version: 1, tasks }));
  const store = useTaskStore();
  store.initializeStorage();
  return store;
}

function task(id, overrides = {}) {
  return {
    id,
    title: `Задача ${id}`,
    description: "",
    project: "study",
    priority: "medium",
    status: "todo",
    dueDate: "2026-11-17",
    createdAt: "2026-11-17T08:00:00.000Z",
    ...overrides,
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.stubGlobal("localStorage", storageMock());
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-17T12:00:00"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("task store", () => {
  it("loads an intentionally empty task list instead of restoring examples", () => {
    const store = createStoreWith([]);
    expect(store.tasks).toEqual([]);
    expect(store.stats).toEqual({
      total: 0,
      active: 0,
      completed: 0,
      overdue: 0,
    });
  });

  it("creates, updates, completes and deletes tasks with synchronous persistence", () => {
    const store = createStoreWith([]);
    const added = store.addTask({
      title: "  Изучить Pinia  ",
      project: "study",
      dueDate: "2026-11-16",
    });
    expect(added.title).toBe("Изучить Pinia");
    expect(store.stats.overdue).toBe(1);
    expect(JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)).tasks[0].id).toBe(
      added.id,
    );
    store.updateTask(added.id, { description: "Практика", priority: "high" });
    expect(store.tasks[0].description).toBe("Практика");
    store.setStatus(added.id, "done");
    expect(store.stats).toEqual({
      total: 1,
      active: 0,
      completed: 1,
      overdue: 0,
    });
    expect(store.projectCounts.study).toBe(0);
    expect(store.deleteTask(added.id)).toBe(true);
    expect(JSON.parse(localStorage.getItem(TASK_STORAGE_KEY)).tasks).toEqual(
      [],
    );
  });

  it("rejects invalid mutations without changing existing tasks", () => {
    const store = createStoreWith([task("one")]);
    expect(() => store.addTask({ title: "   " })).toThrow();
    expect(() => store.addTask({ title: "a".repeat(121) })).toThrow();
    expect(() =>
      store.addTask({ title: "Date", dueDate: "2026-02-30" }),
    ).toThrow();
    expect(() => store.updateTask("one", { project: "missing" })).toThrow();
    expect(() => store.setStatus("one", "missing")).toThrow();
    expect(() => store.updateTask("missing", { title: "Новое" })).toThrow();
    expect(store.tasks).toHaveLength(1);
    expect(store.tasks[0].title).toBe("Задача one");
  });

  it("keeps the application usable when storage is unavailable or malformed", () => {
    localStorage.getItem.mockReturnValue("{broken");
    const store = useTaskStore();
    expect(() => store.initializeStorage()).not.toThrow();
    expect(store.tasks).toHaveLength(8);
    expect(store.storageError).not.toBe("");
    localStorage.setItem.mockImplementation(() => {
      throw new Error("Full");
    });
    expect(() => store.addTask({ title: "Новая задача" })).not.toThrow();
    expect(store.tasks).toHaveLength(9);
    expect(store.storageError).toContain("Не удалось сохранить");
  });

  it("initializes once and keeps user changes on repeated initialization", () => {
    const store = createStoreWith([]);
    store.addTask({ title: "Сохранить прогресс" });
    store.initializeStorage();
    expect(store.tasks).toHaveLength(1);
    expect(localStorage.getItem).toHaveBeenCalledTimes(1);
  });
});

describe("task filters", () => {
  it("combines project, search, status and priority without mutating store order", () => {
    const store = createStoreWith([
      task("a", { title: "Разобрать Pinia", priority: "high" }),
      task("b", { title: "Разобрать Pinia", priority: "low" }),
      task("c", {
        title: "Прочитать документацию",
        description: "Pinia",
        priority: "high",
        status: "done",
      }),
      task("d", {
        title: "Разобрать Pinia",
        project: "work",
        priority: "high",
      }),
    ]);
    const filters = useTaskFilters(store);
    filters.selectProject("study");
    filters.search.value = "  PINIA ";
    filters.priority.value = "high";
    filters.status.value = "todo";
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual(["a"]);
    expect(filters.activeFilterCount.value).toBe(3);
    filters.resetFilters();
    expect(filters.project.value).toBe("study");
    expect(filters.filteredTasks.value).toHaveLength(3);
    expect(store.tasks.map((item) => item.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("separates today, upcoming and completed views and resets project selection", () => {
    const store = createStoreWith([
      task("today"),
      task("later", { dueDate: "2026-11-18" }),
      task("done", { status: "done" }),
      task("none", { dueDate: null }),
      task("overdue", { dueDate: "2026-11-16" }),
    ]);
    const filters = useTaskFilters(store);
    filters.selectProject("work");
    filters.selectView("today");
    expect(filters.project.value).toBe("all");
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual([
      "today",
    ]);
    filters.selectView("upcoming");
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual([
      "later",
    ]);
    filters.selectView("completed");
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual([
      "done",
    ]);
  });

  it("sorts due dates before undated tasks and supports priority sorting", () => {
    const store = createStoreWith([
      task("none", { dueDate: null, priority: "high" }),
      task("later", { dueDate: "2026-11-19", priority: "low" }),
      task("earlier", { dueDate: "2026-11-18", priority: "medium" }),
    ]);
    const filters = useTaskFilters(store);
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual([
      "earlier",
      "later",
      "none",
    ]);
    filters.sort.value = "priority";
    expect(filters.filteredTasks.value.map((item) => item.id)).toEqual([
      "none",
      "earlier",
      "later",
    ]);
  });
});

describe("task form", () => {
  it("uses separate drafts, validates on submit and resets between sessions", () => {
    const store = createStoreWith([task("one")]);
    const editor = useTaskForm();
    editor.openEdit(store.tasks[0]);
    editor.form.title = "Изменённая задача";
    expect(store.tasks[0].title).toBe("Задача one");
    editor.close();
    expect(store.tasks[0].title).toBe("Задача one");
    editor.openCreate("personal");
    expect(editor.form.title).toBe("");
    expect(editor.form.project).toBe("personal");
    expect(() => editor.submit(store)).toThrow();
    expect(editor.isOpen.value).toBe(true);
    editor.form.title = "Личная задача";
    editor.submit(store);
    expect(editor.isOpen.value).toBe(false);
    expect(store.tasks).toHaveLength(2);
    editor.openEdit(store.tasks[0]);
    editor.form.title = "Изменённая задача";
    editor.submit(store);
    expect(store.tasks[0].title).toBe("Изменённая задача");
  });
});
