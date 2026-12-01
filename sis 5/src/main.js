import { createApp } from "vue";
import { createPinia } from "pinia";
import {
  Alert,
  Button,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Dropdown,
  Form,
  Input,
  Menu,
  Modal,
  Popconfirm,
  Progress,
  Select,
} from "ant-design-vue";
import "ant-design-vue/dist/reset.css";
import dayjs from "dayjs";
import "dayjs/locale/ru";
import App from "./App.vue";
import { createAppRouter } from "./router";
import "./style.css";

dayjs.locale("ru");

// SIS 6: router использует то же хранилище Pinia, что и приложение.
const pinia = createPinia();
const router = createAppRouter(pinia);
const app = createApp(App).use(pinia).use(router);
[
  Alert,
  Button,
  Checkbox,
  ConfigProvider,
  DatePicker,
  Dropdown,
  Form,
  Input,
  Menu,
  Modal,
  Popconfirm,
  Progress,
  Select,
].forEach((component) => app.use(component));
app.mount("#app");
