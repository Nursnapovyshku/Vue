import { reactive, ref } from "vue";

function emptyForm(project = "study") {
  return {
    title: "",
    description: "",
    project,
    priority: "medium",
    status: "todo",
    dueDate: null,
  };
}

export function useTaskForm() {
  const form = reactive(emptyForm());
  const editingId = ref(null);
  const isOpen = ref(false);

  function openCreate(project = "study") {
    Object.assign(form, emptyForm(project === "all" ? "study" : project));
    editingId.value = null;
    isOpen.value = true;
  }

  function openEdit(task) {
    Object.assign(form, {
      title: task.title,
      description: task.description,
      project: task.project,
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate,
    });
    editingId.value = task.id;
    isOpen.value = true;
  }

  function close() {
    isOpen.value = false;
  }

  function submit(store) {
    const task = editingId.value
      ? store.updateTask(editingId.value, { ...form })
      : store.addTask({ ...form });
    close();
    return task;
  }

  return { form, editingId, isOpen, openCreate, openEdit, close, submit };
}
