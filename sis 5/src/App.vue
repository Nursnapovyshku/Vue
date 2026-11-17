<script setup>
import { computed, ref } from "vue";
import { message } from "ant-design-vue";
import ruRU from "ant-design-vue/es/locale/ru_RU";
import dayjs from "dayjs";
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  CalendarOutlined,
  CheckOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseOutlined,
  FlagOutlined,
  FolderOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  MenuOutlined,
  PlusOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons-vue";
import { PROJECTS, PRIORITIES, STATUSES, useTaskStore } from "./stores/tasks";
import { useTaskFilters } from "./composables/useTaskFilters";
import { useTaskForm } from "./composables/useTaskForm";
import TaskEditor from "./components/TaskEditor.vue";
import TaskItem from "./components/TaskItem.vue";

const store = useTaskStore();
store.initializeStorage();
const filters = useTaskFilters(store);
const {
  view,
  project,
  search,
  status,
  priority,
  sort,
  filteredTasks,
  activeFilterCount,
} = filters;
const editor = useTaskForm();
const layout = ref("list");
const mobileMenuOpen = ref(false);
const aboutOpen = ref(false);

const theme = {
  token: {
    colorPrimary: "#7561df",
    colorInfo: "#7561df",
    colorSuccess: "#339a78",
    colorText: "#303248",
    colorTextSecondary: "#838494",
    colorBorder: "#e9e9f0",
    borderRadius: 8,
    fontFamily: "'Segoe UI', sans-serif",
    controlHeight: 38,
  },
};
const today = dayjs().format("YYYY-MM-DD");
const dateLabel = dayjs().format("D MMMM, YYYY");
const inProgress = computed(
  () => store.tasks.filter((task) => task.status === "in-progress").length,
);
const completion = computed(() =>
  store.stats.total
    ? Math.round((store.stats.completed / store.stats.total) * 100)
    : 0,
);
const navigation = computed(() => [
  {
    id: "all",
    label: "Все задачи",
    icon: AppstoreOutlined,
    count: store.stats.total,
  },
  {
    id: "today",
    label: "На сегодня",
    icon: CalendarOutlined,
    count: store.tasks.filter(
      (task) => task.dueDate === today && task.status !== "done",
    ).length,
  },
  {
    id: "upcoming",
    label: "Предстоящие",
    icon: ClockCircleOutlined,
    count: store.tasks.filter(
      (task) => task.dueDate > today && task.status !== "done",
    ).length,
  },
  {
    id: "completed",
    label: "Выполненные",
    icon: CheckCircleOutlined,
    count: store.stats.completed,
  },
]);
const sectionTitle = computed(() =>
  project.value !== "all"
    ? (PROJECTS.find((item) => item.id === project.value)?.label ?? "Задачи")
    : (navigation.value.find((item) => item.id === view.value)?.label ??
      "Все задачи"),
);
const statusOptions = [
  { value: "all", label: "Все статусы" },
  ...STATUSES.map((item) => ({ value: item.id, label: item.label })),
];
const priorityOptions = [
  { value: "all", label: "Любой приоритет" },
  ...PRIORITIES.map((item) => ({ value: item.id, label: item.label })),
];
const sortOptions = [
  { value: "due", label: "По сроку" },
  { value: "priority", label: "По приоритету" },
  { value: "newest", label: "Сначала новые" },
];
const columns = computed(() =>
  STATUSES.map((column) => ({
    ...column,
    tasks: filteredTasks.value.filter((task) => task.status === column.id),
  })),
);

function selectView(value) {
  filters.selectView(value);
  mobileMenuOpen.value = false;
}
function selectProject(value) {
  filters.selectProject(value);
  mobileMenuOpen.value = false;
}
function createTask() {
  editor.openCreate(project.value === "all" ? "study" : project.value);
}
function deleteTask(id) {
  store.deleteTask(id);
  message.success("Задача удалена");
}
function changeStatus(id, nextStatus) {
  store.setStatus(id, nextStatus);
}
</script>

<template>
  <a-config-provider :locale="ruRU" :theme="theme">
    <div class="workspace">
      <button
        v-if="mobileMenuOpen"
        class="sidebar-overlay"
        aria-label="Закрыть меню"
        @click="mobileMenuOpen = false"
      ></button>
      <aside
        class="sidebar"
        :class="{ 'sidebar--open': mobileMenuOpen }"
        aria-label="Навигация"
      >
        <a class="brand" href="#" @click.prevent="selectView('all')">
          <span class="brand-symbol"><CheckOutlined /></span>
          <span>taskly<span class="brand-period">.</span></span>
        </a>
        <button
          class="mobile-close icon-button"
          aria-label="Закрыть меню"
          @click="mobileMenuOpen = false"
        >
          <CloseOutlined />
        </button>
        <div class="workspace-label">
          <span class="workspace-avatar">M</span
          ><span>Моё пространство<small>Личный рабочий стол</small></span>
        </div>

        <p class="nav-caption">ОБЗОР</p>
        <nav class="nav-list">
          <button
            v-for="item in navigation"
            :key="item.id"
            class="nav-item"
            :class="{ active: view === item.id && project === 'all' }"
            :aria-current="
              view === item.id && project === 'all' ? 'page' : undefined
            "
            @click="selectView(item.id)"
          >
            <component :is="item.icon" /><span>{{ item.label }}</span
            ><span class="nav-count">{{ item.count }}</span>
          </button>
        </nav>

        <p class="nav-caption project-caption">
          МОИ ПРОЕКТЫ <FolderOutlined />
        </p>
        <nav class="nav-list" aria-label="Проекты">
          <button
            v-for="item in PROJECTS"
            :key="item.id"
            class="nav-item project-item"
            :class="{ active: project === item.id }"
            :aria-current="project === item.id ? 'page' : undefined"
            @click="selectProject(item.id)"
          >
            <span
              class="project-dot"
              :style="{ backgroundColor: item.color }"
            ></span
            ><span>{{ item.label }}</span
            ><span class="nav-count">{{
              store.projectCounts[item.id] || 0
            }}</span>
          </button>
        </nav>

        <div class="sidebar-bottom">
          <div class="small-note">
            <span class="note-icon">✦</span>
            <p>Большие дела начинаются<br />с маленькой задачи.</p>
          </div>
          <button class="about-button" @click="aboutOpen = true">
            <InfoCircleOutlined /> О приложении <ArrowRightOutlined />
          </button>
          <div class="local-status">
            <span :class="{ warning: store.storageError }"></span
            >{{
              store.storageError
                ? "Сохранение недоступно"
                : "Данные хранятся в браузере"
            }}
          </div>
        </div>
      </aside>

      <div class="main-shell">
        <header class="topbar">
          <div class="breadcrumb">
            <button
              class="mobile-menu icon-button"
              aria-label="Открыть меню"
              @click="mobileMenuOpen = true"
            >
              <MenuOutlined /></button
            ><span>Рабочее пространство</span
            ><span class="breadcrumb-divider">/</span
            ><strong>Мои задачи</strong>
          </div>
          <div class="topbar-right">
            <span class="current-date"><CalendarOutlined />{{ dateLabel }}</span
            ><span class="user-avatar" aria-label="Личное пространство">Я</span>
          </div>
        </header>

        <main class="main-content">
          <div class="page-heading">
            <div>
              <p class="eyebrow">ПЛАНИРУЙТЕ. ДЕЙСТВУЙТЕ. УСПЕВАЙТЕ.</p>
              <h1>Мои задачи<span class="heading-dot">.</span></h1>
              <p class="page-description">
                Всё важное в одном месте. Сфокусируйтесь на главном.
              </p>
            </div>
            <a-button
              type="primary"
              size="large"
              class="create-button"
              @click="createTask"
              ><template #icon><PlusOutlined /></template>Новая задача</a-button
            >
          </div>

          <a-alert
            v-if="store.storageError"
            class="storage-alert"
            type="warning"
            show-icon
            :message="store.storageError"
          />

          <section class="stats-grid" aria-label="Статистика задач">
            <div class="stat-card">
              <span class="stat-icon stat-icon--purple"
                ><AppstoreOutlined
              /></span>
              <div>
                <span class="stat-label">Всего задач</span
                ><strong
                  >{{ store.stats.total }}<span>в пространстве</span></strong
                >
              </div>
            </div>
            <div class="stat-card">
              <span class="stat-icon stat-icon--blue"
                ><ClockCircleOutlined
              /></span>
              <div>
                <span class="stat-label">В работе</span
                ><strong>{{ inProgress }}<span>шаг за шагом</span></strong>
              </div>
            </div>
            <div class="stat-card">
              <span class="stat-icon stat-icon--green"
                ><CheckCircleOutlined
              /></span>
              <div>
                <span class="stat-label">Выполнено</span
                ><strong
                  >{{ store.stats.completed
                  }}<span>отличная работа</span></strong
                >
              </div>
            </div>
            <div class="stat-card">
              <span class="stat-icon stat-icon--orange"><FlagOutlined /></span>
              <div>
                <span class="stat-label">Просрочено</span
                ><strong
                  >{{ store.stats.overdue }}<span>ждут внимания</span></strong
                >
              </div>
            </div>
          </section>

          <section class="progress-banner" aria-label="Прогресс выполнения">
            <span class="progress-art"><CheckOutlined /></span>
            <div class="progress-copy">
              <h2>
                {{
                  completion === 100
                    ? "Всё готово. Вы отлично справились!"
                    : "Каждая задача — маленькая победа"
                }}
              </h2>
              <p>
                {{
                  store.stats.total
                    ? `Выполнено ${store.stats.completed} из ${store.stats.total} задач. Продолжайте в своём темпе.`
                    : "Добавьте первую задачу и начните двигаться к своей цели."
                }}
              </p>
            </div>
            <div class="progress-meter">
              <div>
                <span>Общий прогресс</span><strong>{{ completion }}%</strong>
              </div>
              <a-progress
                :percent="completion"
                :show-info="false"
                stroke-color="#8b75e7"
                trail-color="#e4ddf9"
                :stroke-width="7"
              />
            </div>
          </section>

          <section class="task-section" aria-labelledby="task-section-title">
            <div class="section-heading">
              <h2 id="task-section-title">
                {{ sectionTitle }}
                <span class="section-count">{{ filteredTasks.length }}</span>
              </h2>
              <div class="view-switch" aria-label="Вид задач">
                <button
                  :class="{ selected: layout === 'list' }"
                  :aria-pressed="layout === 'list'"
                  @click="layout = 'list'"
                >
                  <UnorderedListOutlined /> Список</button
                ><button
                  :class="{ selected: layout === 'board' }"
                  :aria-pressed="layout === 'board'"
                  @click="layout = 'board'"
                >
                  <AppstoreOutlined /> Доска
                </button>
              </div>
            </div>
            <div class="filter-bar">
              <a-input
                v-model:value="search"
                allow-clear
                placeholder="Найти задачу…"
                aria-label="Поиск задач"
                class="task-search"
                ><template #prefix><SearchOutlined /></template
              ></a-input>
              <div class="filter-controls">
                <a-select
                  v-model:value="status"
                  :options="statusOptions"
                  aria-label="Фильтр по статусу"
                  class="status-filter"
                /><a-select
                  v-model:value="priority"
                  :options="priorityOptions"
                  aria-label="Фильтр по приоритету"
                  class="priority-filter"
                /><span class="filter-divider"></span
                ><a-select
                  v-model:value="sort"
                  :options="sortOptions"
                  aria-label="Сортировка задач"
                  class="sort-filter"
                />
              </div>
            </div>
            <div v-if="activeFilterCount" class="filter-summary">
              <span>Активных фильтров: {{ activeFilterCount }}</span
              ><button @click="filters.resetFilters()">
                Сбросить <CloseOutlined />
              </button>
            </div>

            <div v-if="!filteredTasks.length" class="empty-state">
              <span class="empty-icon"><InboxOutlined /></span>
              <h3>
                {{
                  store.tasks.length
                    ? "Здесь пока нет задач"
                    : "Всё начинается с первой задачи"
                }}
              </h3>
              <p>
                {{
                  store.tasks.length
                    ? "Измените фильтры или добавьте новую задачу в этот раздел."
                    : "Запишите то, что хотите сделать. Остальное станет проще."
                }}
              </p>
              <a-button type="primary" @click="createTask"
                ><PlusOutlined /> Добавить задачу</a-button
              >
            </div>

            <div v-else-if="layout === 'list'" class="task-list">
              <div class="list-header">
                <span>ЗАДАЧА</span><span>ПРОЕКТ</span><span>ПРИОРИТЕТ</span
                ><span>СРОК</span><span>СТАТУС</span><span></span>
              </div>
              <TaskItem
                v-for="task in filteredTasks"
                :key="task.id"
                :task="task"
                layout="list"
                @edit="editor.openEdit"
                @delete="deleteTask"
                @status="changeStatus"
              />
            </div>

            <div v-else class="board-grid">
              <section
                v-for="column in columns"
                :key="column.id"
                class="board-column"
              >
                <div class="board-column-heading">
                  <h3>
                    <span :style="{ backgroundColor: column.color }"></span
                    >{{ column.label }}<small>{{ column.tasks.length }}</small>
                  </h3>
                  <button
                    class="icon-button"
                    :aria-label="`Добавить задачу: ${column.label}`"
                    @click="
                      createTask();
                      editor.form.status = column.id;
                    "
                  >
                    <PlusOutlined />
                  </button>
                </div>
                <div class="board-cards">
                  <TaskItem
                    v-for="task in column.tasks"
                    :key="task.id"
                    :task="task"
                    layout="board"
                    @edit="editor.openEdit"
                    @delete="deleteTask"
                    @status="changeStatus"
                  />
                  <p v-if="!column.tasks.length" class="empty-column">
                    Задач пока нет
                  </p>
                </div>
              </section>
            </div>
            <footer class="task-footer">
              <span
                >{{ filteredTasks.length }} из
                {{ store.stats.total }} задач</span
              ><span
                ><span class="footer-dot"></span>Ваши планы. Ваш темп.</span
              >
            </footer>
          </section>
          <p class="page-footer">
            Освободите мысли для идей — задачи мы запомним.
          </p>
        </main>
      </div>
    </div>
    <TaskEditor
      :controller="editor"
      :store="store"
      @saved="message.success('Задача сохранена')"
    />
    <a-modal v-model:open="aboutOpen" title="Немного о Taskly" :footer="null"
      ><div class="about-content">
        <span class="brand-symbol"><CheckOutlined /></span>
        <p>Ваше спокойное пространство для учёбы, работы и личных планов.</p>
        <p>
          Создавайте задачи, задавайте сроки и приоритеты. Переключайтесь между
          списком и доской, чтобы видеть общую картину.
        </p>
        <a-alert
          type="info"
          show-icon
          message="Задачи сохраняются в этом браузере"
          description="Регистрация не нужна. При очистке данных браузера сохранённые задачи будут удалены. Данные между устройствами не синхронизируются."
        />
        <p class="about-credit">
          Учебный проект SIS 5 · Vue 3 · Pinia · Ant Design Vue
        </p>
      </div></a-modal
    >
  </a-config-provider>
</template>
