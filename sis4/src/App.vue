<script setup>
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import ruRU from 'ant-design-vue/es/locale/ru_RU'

const activePage = ref('overview')
const students = ref([])
const tasks = ref([])
const loading = ref(false)
const error = ref('')
const search = ref('')
const taskStatus = ref('all')

const pageTitles = {
  overview: 'Обзор',
  students: 'Студенты',
  tasks: 'Задания',
}

const studentColumns = [
  { title: 'Студент', dataIndex: 'name', key: 'name' },
  { title: 'Email', dataIndex: 'email', key: 'email' },
  { title: 'Город', dataIndex: ['address', 'city'], key: 'city' },
]

const taskColumns = [
  { title: '№', dataIndex: 'id', key: 'id', width: 60 },
  { title: 'Задание', dataIndex: 'title', key: 'title' },
  { title: 'Студент', key: 'student', width: 190 },
  { title: 'Статус', key: 'status', width: 150 },
]

// computed автоматически пересчитывает результат при изменении данных.
const completedTasks = computed(() => tasks.value.filter(task => task.completed).length)
const progress = computed(() => {
  if (tasks.value.length === 0) return 0
  return Math.round(completedTasks.value / tasks.value.length * 100)
})

const filteredStudents = computed(() => {
  const text = search.value.trim().toLowerCase()
  return students.value.filter(student =>
    student.name.toLowerCase().includes(text) || student.email.toLowerCase().includes(text),
  )
})

const filteredTasks = computed(() => {
  if (taskStatus.value === 'done') return tasks.value.filter(task => task.completed)
  if (taskStatus.value === 'pending') return tasks.value.filter(task => !task.completed)
  return tasks.value
})

function getStudentName(userId) {
  const student = students.value.find(student => student.id === userId)
  return student ? student.name : `Студент №${userId}`
}

// Два обычных GET-запроса. try/catch/finally отвечает за три состояния интерфейса.
async function loadData() {
  loading.value = true
  error.value = ''

  try {
    const studentsResponse = await axios.get('https://jsonplaceholder.typicode.com/users', {
      timeout: 10000,
    })
    const tasksResponse = await axios.get('https://jsonplaceholder.typicode.com/todos?_limit=30', {
      timeout: 10000,
    })
    students.value = studentsResponse.data
    tasks.value = tasksResponse.data
  } catch {
    error.value = 'Не удалось загрузить данные. Проверьте подключение к интернету и попробуйте ещё раз.'
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <a-config-provider :locale="ruRU" :theme="{ token: { colorPrimary: '#27765e', borderRadius: 10 } }">
    <a-layout class="dashboard">
      <aside class="sidebar">
        <a class="brand" href="#" aria-label="На главную" @click.prevent="activePage = 'overview'">
          <span class="brand-icon">s.</span>
          <span>student<span class="brand-subtitle">Личный кабинет</span></span>
        </a>

        <div class="menu-caption">ВАШЕ ПРОСТРАНСТВО</div>
        <a-menu
          class="navigation"
          theme="dark"
          mode="inline"
          :selected-keys="[activePage]"
          @click="activePage = $event.key"
        >
          <a-menu-item key="overview"><span class="nav-number">01</span>Обзор</a-menu-item>
          <a-menu-item key="students"><span class="nav-number">02</span>Студенты</a-menu-item>
          <a-menu-item key="tasks"><span class="nav-number">03</span>Задания</a-menu-item>
        </a-menu>

        <div class="sidebar-note">
          <span class="course-label">SIS 4</span>
          <p>JS Framework Vue</p>
          <span>Учебный проект</span>
        </div>
      </aside>

      <a-layout class="main-layout">
        <header class="topbar">
          <span>Личный кабинет <span class="breadcrumb-divider">/</span> {{ pageTitles[activePage] }}</span>
          <div class="account"><span>Student Dashboard</span><a-avatar>ST</a-avatar></div>
        </header>

        <a-layout-content class="content">
          <div class="page-heading">
            <div><p class="eyebrow">STUDENT DASHBOARD</p><h1>{{ pageTitles[activePage] }}</h1></div>
            <a-button :loading="loading" @click="loadData">Обновить данные</a-button>
          </div>

          <div v-if="loading" class="loading-state" role="status">
            <a-spin size="large" />
            <p>Загрузка данных...</p>
          </div>

          <a-alert v-else-if="error" type="error" message="Ошибка загрузки" show-icon role="alert">
            <template #description>
              <p>{{ error }}</p>
              <a-button danger @click="loadData">Попробовать снова</a-button>
            </template>
          </a-alert>

          <template v-else>
            <a-alert
              class="success-notice"
              type="success"
              :message="`Данные загружены: ${students.length} студентов и ${tasks.length} заданий`"
              show-icon
              role="status"
            />

            <template v-if="activePage === 'overview'">
              <section class="welcome-banner">
                <div><span class="welcome-label">ВСЁ В ОДНОМ МЕСТЕ</span><h2>Учёба под контролем.</h2><p>Студенты, задания и общий прогресс вашей группы.</p></div>
                <a-button type="primary" @click="activePage = 'tasks'">К заданиям <span aria-hidden="true">→</span></a-button>
              </section>

              <div class="stats-grid">
                <a-card><span class="stat-label">Студенты</span><a-statistic :value="students.length" /><span class="stat-note">В списке группы</span></a-card>
                <a-card><span class="stat-label">Всего заданий</span><a-statistic :value="tasks.length" /><span class="stat-note">Загружено из REST API</span></a-card>
                <a-card><span class="stat-label">Выполнено</span><a-statistic :value="completedTasks" :value-style="{ color: '#27765e' }" /><span class="stat-note">Осталось: {{ tasks.length - completedTasks }}</span></a-card>
              </div>

              <div class="overview-grid">
                <a-card title="Студенты группы" class="students-preview">
                  <template #extra><a-button type="link" @click="activePage = 'students'">Все студенты →</a-button></template>
                  <a-table :columns="studentColumns.slice(0, 2)" :data-source="students.slice(0, 5)" row-key="id" :pagination="false" :scroll="{ x: 420 }" size="middle" />
                </a-card>

                <a-card title="Прогресс заданий" class="progress-card">
                  <a-progress type="circle" :percent="progress" :size="148" stroke-color="#27765e" />
                  <h3>{{ completedTasks }} из {{ tasks.length }} выполнено</h3>
                  <p>Общий прогресс по загруженным заданиям</p>
                  <div class="progress-legend"><span><i class="legend-dot done"></i>Выполнено</span><strong>{{ completedTasks }}</strong></div>
                  <div class="progress-legend"><span><i class="legend-dot"></i>В процессе</span><strong>{{ tasks.length - completedTasks }}</strong></div>
                </a-card>
              </div>
            </template>

            <a-card v-else-if="activePage === 'students'" title="Список студентов">
              <div class="table-toolbar">
                <p>Контакты и информация о студентах группы.</p>
                <a-input v-model:value="search" placeholder="Поиск по имени или email" aria-label="Поиск студентов" allow-clear class="search-input" />
              </div>
              <a-table :columns="studentColumns" :data-source="filteredStudents" row-key="id" :pagination="{ pageSize: 5, showSizeChanger: false }" :scroll="{ x: 620 }">
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'name'">
                    <div class="student-name"><a-avatar>{{ record.name.charAt(0) }}</a-avatar><span>{{ record.name }}</span></div>
                  </template>
                </template>
              </a-table>
              <p class="result-count">Найдено студентов: {{ filteredStudents.length }}</p>
            </a-card>

            <a-card v-else-if="activePage === 'tasks'" title="Список заданий">
              <div class="table-toolbar">
                <p>Задания студентов и статус выполнения.</p>
                <a-select
                  v-model:value="taskStatus"
                  aria-label="Фильтр заданий"
                  class="status-select"
                  :options="[
                    { value: 'all', label: 'Все задания' },
                    { value: 'done', label: 'Выполнено' },
                    { value: 'pending', label: 'В процессе' },
                  ]"
                />
              </div>
              <a-table :columns="taskColumns" :data-source="filteredTasks" row-key="id" :pagination="{ pageSize: 6, showSizeChanger: false }" :scroll="{ x: 700 }">
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'student'">{{ getStudentName(record.userId) }}</template>
                  <template v-else-if="column.key === 'status'"><a-tag :color="record.completed ? 'success' : 'gold'">{{ record.completed ? 'Выполнено' : 'В процессе' }}</a-tag></template>
                </template>
              </a-table>
              <p class="result-count">Найдено заданий: {{ filteredTasks.length }}</p>
            </a-card>
          </template>

          <footer class="footer"><span>SIS 4 · Vue + Ant Design Vue</span><span>Учебные данные: <a href="https://jsonplaceholder.typicode.com" target="_blank" rel="noreferrer">JSONPlaceholder ↗</a></span></footer>
        </a-layout-content>
      </a-layout>
    </a-layout>
  </a-config-provider>
</template>
