<script setup>
import { computed, nextTick, ref, unref, watch } from "vue";
import {
  CalendarOutlined,
  EditOutlined,
  PlusOutlined,
} from "@ant-design/icons-vue";
import { PROJECTS, PRIORITIES, STATUSES } from "../stores/tasks";

const props = defineProps({
  controller: { type: Object, required: true },
  store: { type: Object, required: true },
});
const emit = defineEmits(["saved"]);
const formRef = ref();
const error = ref("");
const submitting = ref(false);
const isOpen = computed(() => unref(props.controller.isOpen));
const isEditing = computed(() => Boolean(unref(props.controller.editingId)));
const optionsFor = (values) =>
  values.map(({ id, label }) => ({ value: id, label }));
const rules = {
  title: [
    {
      required: true,
      validator: (_, value) =>
        value?.trim()
          ? Promise.resolve()
          : Promise.reject(new Error("Введите название задачи.")),
      trigger: "blur",
    },
  ],
  project: [{ required: true, message: "Выберите проект." }],
  priority: [{ required: true, message: "Выберите приоритет." }],
  status: [{ required: true, message: "Выберите статус." }],
};

watch(isOpen, async (open) => {
  if (open) {
    error.value = "";
    await nextTick();
    formRef.value?.clearValidate();
  }
});

async function save() {
  if (submitting.value) return;
  error.value = "";
  submitting.value = true;
  try {
    await formRef.value.validate();
    const task = props.controller.submit(props.store);
    emit("saved", task);
  } catch (failure) {
    if (!failure.errorFields)
      error.value = failure.message || "Не удалось сохранить задачу.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <a-modal
    :open="isOpen"
    :width="580"
    :title="isEditing ? 'Редактировать задачу' : 'Новая задача'"
    :destroy-on-close="true"
    @cancel="controller.close()"
  >
    <div class="task-editor-intro">
      <span class="task-editor-icon"
        ><EditOutlined v-if="isEditing" /><PlusOutlined v-else
      /></span>
      <p>
        {{
          isEditing
            ? "Обновите детали и продолжайте двигаться к цели."
            : "Большие результаты начинаются с одной небольшой задачи."
        }}
      </p>
    </div>
    <a-alert
      v-if="error"
      class="task-editor-error"
      :message="error"
      type="error"
      show-icon
    />
    <a-form
      ref="formRef"
      :model="controller.form"
      :rules="rules"
      layout="vertical"
      @finish="save"
    >
      <a-form-item label="Название задачи" name="title">
        <a-input
          v-model:value="controller.form.title"
          placeholder="Что нужно сделать?"
          :maxlength="120"
          show-count
          autofocus
        />
      </a-form-item>
      <a-form-item label="Описание" name="description">
        <a-textarea
          v-model:value="controller.form.description"
          placeholder="Добавьте детали, которые помогут начать"
          :rows="3"
          :maxlength="2000"
          show-count
        />
      </a-form-item>
      <div class="task-editor-row">
        <a-form-item label="Проект" name="project">
          <a-select
            v-model:value="controller.form.project"
            :options="optionsFor(PROJECTS)"
          />
        </a-form-item>
        <a-form-item label="Приоритет" name="priority">
          <a-select
            v-model:value="controller.form.priority"
            :options="optionsFor(PRIORITIES)"
          />
        </a-form-item>
      </div>
      <div class="task-editor-row">
        <a-form-item label="Срок выполнения" name="dueDate">
          <a-date-picker
            v-model:value="controller.form.dueDate"
            value-format="YYYY-MM-DD"
            format="DD.MM.YYYY"
            placeholder="Выберите дату"
            class="task-editor-date"
          >
            <template #suffixIcon><CalendarOutlined /></template>
          </a-date-picker>
        </a-form-item>
        <a-form-item label="Статус" name="status">
          <a-select
            v-model:value="controller.form.status"
            :options="optionsFor(STATUSES)"
          />
        </a-form-item>
      </div>
    </a-form>
    <template #footer>
      <a-button @click="controller.close()">Отмена</a-button>
      <a-button type="primary" :loading="submitting" @click="save">{{
        isEditing ? "Сохранить изменения" : "Создать задачу"
      }}</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.task-editor-intro {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 22px 0 24px;
}
.task-editor-intro p {
  color: #828294;
  font-size: 13px;
  line-height: 1.6;
  margin: 0;
}
.task-editor-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #f1efff;
  color: #7160e8;
  display: grid;
  place-items: center;
  font-size: 19px;
  flex-shrink: 0;
}
.task-editor-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.task-editor-date {
  width: 100%;
}
.task-editor-error {
  margin-bottom: 18px;
}
@media (max-width: 480px) {
  .task-editor-row {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
</style>
