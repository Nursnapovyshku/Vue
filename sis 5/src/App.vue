<script setup>
import { RouterView } from "vue-router";
import ruRU from "ant-design-vue/es/locale/ru_RU";

// Общая тема для страницы входа и менеджера задач.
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
</script>

<template>
  <a-config-provider :locale="ruRU" :theme="theme">
    <RouterView />
  </a-config-provider>
</template>
