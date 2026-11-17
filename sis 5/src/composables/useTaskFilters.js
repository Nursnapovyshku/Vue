import { computed, ref } from "vue";
import { toDateKey } from "../stores/tasks";

const priorityRank = { high: 0, medium: 1, low: 2 };

export function useTaskFilters(store) {
  const view = ref("all");
  const project = ref("all");
  const search = ref("");
  const status = ref("all");
  const priority = ref("all");
  const sort = ref("due");

  const filteredTasks = computed(() => {
    const today = toDateKey();
    const query = search.value.trim().toLocaleLowerCase("ru");
    return store.tasks
      .filter((task) => {
        if (
          view.value === "today" &&
          (task.dueDate !== today || task.status === "done")
        )
          return false;
        if (
          view.value === "upcoming" &&
          (!task.dueDate || task.dueDate <= today || task.status === "done")
        )
          return false;
        if (view.value === "completed" && task.status !== "done") return false;
        if (project.value !== "all" && task.project !== project.value)
          return false;
        if (status.value !== "all" && task.status !== status.value)
          return false;
        if (priority.value !== "all" && task.priority !== priority.value)
          return false;
        if (
          query &&
          !`${task.title} ${task.description}`
            .toLocaleLowerCase("ru")
            .includes(query)
        )
          return false;
        return true;
      })
      .sort((left, right) => {
        if (sort.value === "priority") {
          return (
            priorityRank[left.priority] - priorityRank[right.priority] ||
            right.createdAt.localeCompare(left.createdAt)
          );
        }
        if (sort.value === "newest")
          return right.createdAt.localeCompare(left.createdAt);
        return (
          (left.dueDate ?? "9999-12-31").localeCompare(
            right.dueDate ?? "9999-12-31",
          ) || right.createdAt.localeCompare(left.createdAt)
        );
      });
  });

  const activeFilterCount = computed(
    () =>
      Number(Boolean(search.value.trim())) +
      Number(status.value !== "all") +
      Number(priority.value !== "all"),
  );

  function resetFilters() {
    search.value = "";
    status.value = "all";
    priority.value = "all";
    sort.value = "due";
  }

  function selectView(nextView) {
    view.value = nextView;
    project.value = "all";
  }

  function selectProject(nextProject) {
    project.value = nextProject;
    view.value = "all";
  }

  return {
    view,
    project,
    search,
    status,
    priority,
    sort,
    filteredTasks,
    activeFilterCount,
    resetFilters,
    selectView,
    selectProject,
  };
}
