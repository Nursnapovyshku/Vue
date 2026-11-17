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
import "./style.css";

dayjs.locale("ru");

const app = createApp(App).use(createPinia());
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
