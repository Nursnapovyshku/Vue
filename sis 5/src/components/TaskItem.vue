<script setup>
import { computed } from "vue";
import dayjs from "dayjs";
import {
  CalendarOutlined,
  DeleteOutlined,
  EditOutlined,
  MoreOutlined,
  FlagFilled,
} from "@ant-design/icons-vue";
import { PROJECTS, PRIORITIES, STATUSES } from "../stores/tasks";

const props = defineProps({
  task: { type: Object, required: true },
  layout: { type: String, default: "list" },
});
const emit = defineEmits(["edit", "delete", "status"]);
const project = computed(() =>
  PROJECTS.find(({ id }) => id === props.task.project),
);
const priority = computed(() =>
  PRIORITIES.find(({ id }) => id === props.task.priority),
);
const overdue = computed(
  () =>
    props.task.status !== "done" &&
    props.task.dueDate &&
    props.task.dueDate < dayjs().format("YYYY-MM-DD"),
);
const dueLabel = computed(() => {
  if (!props.task.dueDate) return "Без срока";
  const due = dayjs(props.task.dueDate);
  const today = dayjs().startOf("day");
  if (due.isSame(today, "day")) return "Сегодня";
  if (due.isSame(today.add(1, "day"), "day")) return "Завтра";
  if (due.isSame(today.subtract(1, "day"), "day")) return "Вчера";
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
  }).format(due.toDate());
});
const dueTitle = computed(() =>
  props.task.dueDate
    ? dayjs(props.task.dueDate).format("DD.MM.YYYY")
    : "Срок не указан",
);
const statusOptions = STATUSES.map(({ id, label }) => ({ value: id, label }));
function changeStatus(status) {
  emit("status", props.task.id, status);
}
</script>

<template>
  <article
    class="task-item"
    :class="[
      { 'is-done': task.status === 'done', 'is-board': layout === 'board' },
    ]"
  >
    <div class="task-main">
      <a-checkbox
        :checked="task.status === 'done'"
        :aria-label="
          task.status === 'done'
            ? `Вернуть задачу «${task.title}» в работу`
            : `Завершить задачу «${task.title}»`
        "
        @change="changeStatus(task.status === 'done' ? 'todo' : 'done')"
      />
      <button
        class="task-title-button"
        type="button"
        @click="emit('edit', task)"
      >
        <span class="task-title">{{ task.title }}</span>
        <span v-if="task.description" class="task-description">{{
          task.description
        }}</span>
      </button>
    </div>
    <span class="task-project"
      ><span
        class="project-dot"
        :style="{ background: project?.color || '#7160e8' }"
      />{{ project?.label || task.project }}</span
    >
    <span class="task-priority" :class="`priority-${task.priority}`"
      ><FlagFilled />{{ priority?.label || task.priority }}</span
    >
    <span class="task-due" :class="{ 'is-overdue': overdue }" :title="dueTitle"
      ><CalendarOutlined />{{ dueLabel }}</span
    >
    <a-select
      v-if="layout === 'list'"
      :value="task.status"
      :options="statusOptions"
      :aria-label="`Статус задачи «${task.title}»`"
      class="task-status"
      :class="`status-${task.status}`"
      :bordered="false"
      size="small"
      @change="changeStatus"
    />
    <div class="task-actions">
      <a-dropdown :trigger="['click']" placement="bottomRight">
        <a-button
          type="text"
          size="small"
          :aria-label="`Действия с задачей «${task.title}»`"
          ><MoreOutlined
        /></a-button>
        <template #overlay>
          <a-menu>
            <a-menu-item key="edit" @click="emit('edit', task)"
              ><EditOutlined /> Редактировать</a-menu-item
            >
            <a-menu-item
              v-for="item in STATUSES.filter(
                (status) => status.id !== task.status,
              )"
              :key="item.id"
              @click="changeStatus(item.id)"
              >Статус: {{ item.label.toLowerCase() }}</a-menu-item
            >
          </a-menu>
        </template>
      </a-dropdown>
      <a-popconfirm
        title="Удалить задачу?"
        description="Это действие нельзя отменить."
        ok-text="Удалить"
        cancel-text="Отмена"
        :ok-button-props="{ danger: true }"
        placement="topRight"
        @confirm="emit('delete', task.id)"
      >
        <a-button
          type="text"
          size="small"
          class="task-delete"
          :aria-label="`Удалить задачу «${task.title}»`"
          ><DeleteOutlined
        /></a-button>
      </a-popconfirm>
    </div>
  </article>
</template>

<style scoped>
.task-item {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) 120px 115px 105px 144px 62px;
  align-items: center;
  gap: 12px;
  padding: 17px 21px;
  border-bottom: 1px solid #f0f0f5;
  transition: background 0.18s;
}
.task-item:last-child {
  border-bottom: 0;
}
.task-item:hover {
  background: #fcfbff;
}
.task-main {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  min-width: 0;
}
.task-main :deep(.ant-checkbox-wrapper) {
  margin-top: 1px;
}
.task-title-button {
  appearance: none;
  border: 0;
  background: none;
  padding: 0;
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  cursor: pointer;
  font: inherit;
}
.task-title-button:focus-visible {
  outline: 2px solid #7160e8;
  outline-offset: 4px;
  border-radius: 3px;
}
.task-title {
  font-weight: 560;
  font-size: 11px;
  color: #343447;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.task-description {
  color: #9b9baa;
  font-size: 9px;
  line-height: 1.5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.is-done .task-title {
  color: #9b9baa;
  text-decoration: line-through;
}
.task-project {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: #777789;
  font-size: 9px;
  min-width: 0;
}
.project-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.task-priority {
  font-size: 9px;
  font-weight: 500;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  border-radius: 6px;
  padding: 5px 8px;
  width: fit-content;
  line-height: 1.2;
  white-space: nowrap;
}
.task-priority :deep(svg) {
  font-size: 9px;
}
.priority-high {
  color: #d96666;
  background: #fff0ef;
}
.priority-medium {
  color: #bf922f;
  background: #fff8e7;
}
.priority-low {
  color: #609d83;
  background: #edf8f2;
}
.task-due {
  color: #9292a2;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 9px;
  white-space: nowrap;
}
.task-due.is-overdue {
  color: #dc7275;
}
.task-status {
  width: 100%;
  min-width: 0;
  font-size: 9px;
  border-radius: 6px;
}
.task-status :deep(.ant-select-selector) {
  padding: 0 8px !important;
  font-size: 9px;
}
.status-todo {
  background: #f2f3f7;
  color: #828295;
}
.status-in-progress {
  background: #f0edff;
  color: #8070d5;
}
.status-done {
  background: #eef8f3;
  color: #5b9c80;
}
.task-actions {
  display: flex;
  gap: 3px;
}
.task-actions :deep(.ant-btn) {
  color: #a6a5b3;
  width: 28px;
  min-width: 28px;
  height: 28px;
  font-size: 17px;
}
.task-actions .task-delete {
  font-size: 13px;
}
.task-actions .task-delete:hover {
  color: #df6b73;
  background: #fff0f0;
}
.task-item.is-board {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px 8px;
  padding: 17px;
  border: 1px solid #ecebf3;
  border-radius: 12px;
  background: #fff;
  position: relative;
}
.is-board .task-main {
  grid-column: 1 / -1;
  padding-right: 18px;
}
.is-board .task-title {
  font-size: 11px;
}
.is-board .task-description {
  white-space: normal;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.is-board .task-project {
  grid-column: 1;
  font-size: 9px;
}
.is-board .task-priority {
  justify-self: end;
  font-size: 9px;
}
.is-board .task-due {
  grid-column: 1 / -1;
  border-top: 1px solid #f2f1f7;
  padding-top: 13px;
  font-size: 9px;
}
.is-board .task-actions {
  position: absolute;
  right: 10px;
  top: 11px;
  flex-direction: column;
}
.is-board .task-actions .task-delete {
  display: none;
}
.is-board:hover .task-actions .task-delete,
.is-board:focus-within .task-actions .task-delete {
  display: inline-flex;
}
@media (hover: none) {
  .is-board .task-actions .task-delete {
    display: inline-flex;
  }
}
@media (max-width: 1250px) {
  .task-item:not(.is-board) {
    grid-template-columns: minmax(160px, 1fr) 100px 92px 85px 125px 62px;
    gap: 8px;
    padding: 17px;
  }
}
@media (max-width: 1080px) {
  .task-item:not(.is-board) {
    grid-template-columns: minmax(150px, 1fr) 90px 80px 80px 110px 58px;
    gap: 7px;
    padding: 14px;
  }
}
@media (max-width: 900px) {
  .task-item:not(.is-board) {
    grid-template-columns: minmax(160px, 1fr) 100px 92px 85px 125px 62px;
    gap: 8px;
    padding: 17px;
  }
}
@media (max-width: 850px) {
  .task-item:not(.is-board) {
    grid-template-columns: minmax(0, 1fr) 110px;
    padding: 18px 16px;
    gap: 13px 10px;
    position: relative;
  }
  .task-item:not(.is-board) .task-main {
    grid-column: 1 / -1;
    padding-right: 65px;
  }
  .task-item:not(.is-board) .task-title {
    font-size: 12px;
  }
  .task-item:not(.is-board) .task-description {
    font-size: 10px;
  }
  .task-item:not(.is-board) .task-project {
    grid-column: 1;
    grid-row: 2;
    font-size: 11px;
    padding-left: 29px;
  }
  .task-item:not(.is-board) .task-priority {
    grid-column: 2;
    grid-row: 2;
    font-size: 11px;
  }
  .task-item:not(.is-board) .task-due {
    grid-column: 1;
    grid-row: 3;
    font-size: 11px;
    padding-left: 29px;
  }
  .task-item:not(.is-board) .task-status {
    grid-column: 2;
    grid-row: 3;
    font-size: 11px;
  }
  .task-item:not(.is-board) .task-status :deep(.ant-select-selector) {
    font-size: 11px;
  }
  .task-item:not(.is-board) .task-actions {
    position: absolute;
    right: 13px;
    top: 15px;
  }
}
</style>
