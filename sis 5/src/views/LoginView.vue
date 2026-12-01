<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { CheckOutlined, LockOutlined, UserOutlined } from "@ant-design/icons-vue";
import { useAuthStore } from "../stores/auth";

const router = useRouter();
const auth = useAuthStore();
const form = reactive({ username: "", password: "" });
const loading = ref(false);
const error = ref("");

function fillDemo() {
  form.username = "emilys";
  form.password = "emilyspass";
  error.value = "";
}

async function login() {
  if (loading.value) return;
  loading.value = true;
  error.value = "";

  try {
    // SIS 6: сначала получаем токен через store, затем открываем задачи.
    await auth.login(form.username, form.password);
    await router.replace("/tasks");
  } catch (err) {
    error.value = err.message || "Не удалось войти. Попробуйте снова.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <main class="login-page">
    <section class="login-card" aria-labelledby="login-title">
      <div class="brand login-brand">
        <span class="brand-symbol"><CheckOutlined /></span>
        <span>taskly<span class="brand-period">.</span></span>
      </div>

      <h1 id="login-title">С возвращением</h1>
      <p class="login-description">Войдите, чтобы продолжить работу с задачами.</p>

      <a-alert
        v-if="error"
        class="login-error"
        type="error"
        show-icon
        :message="error"
        role="alert"
      />

      <a-form :model="form" layout="vertical" @finish="login">
        <a-form-item
          label="Логин"
          name="username"
          :rules="[{ required: true, whitespace: true, message: 'Введите логин.' }]"
        >
          <a-input
            v-model:value="form.username"
            autocomplete="username"
            placeholder="Введите логин"
            :disabled="loading"
          >
            <template #prefix><UserOutlined /></template>
          </a-input>
        </a-form-item>

        <a-form-item
          label="Пароль"
          name="password"
          :rules="[{ required: true, message: 'Введите пароль.' }]"
        >
          <a-input-password
            v-model:value="form.password"
            autocomplete="current-password"
            placeholder="Введите пароль"
            :disabled="loading"
          >
            <template #prefix><LockOutlined /></template>
          </a-input-password>
        </a-form-item>

        <a-button type="primary" html-type="submit" block :loading="loading">
          Войти
        </a-button>
      </a-form>

      <div class="login-demo">
        <strong>Учебный аккаунт</strong>
        <p>Логин: <code>emilys</code> · Пароль: <code>emilyspass</code></p>
        <a-button type="link" :disabled="loading" @click="fillDemo">
          Заполнить демо-данные
        </a-button>
      </div>
    </section>
  </main>
</template>
