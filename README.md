# Vue

Лабораторные работы по курсу JS Framework Vue.

- [SIS 4: Student Dashboard](sis4/) — Vue 3, Ant Design Vue и REST API через axios.
- [Архив предыдущей работы](VUE.zip).

## Запуск SIS 4

```bash
cd sis4
npm install
npm run dev
```

Подробное описание и объяснение кода: [sis4/README.md](sis4/README.md).

## SIS 6 — авторизация в менеджере задач

**SIS 6 выполнен на основе SIS 5 и находится в папке [sis 5](sis%205/)**, как требуется в задании.

Добавлены вход по токену через учебный API DummyJSON, отдельный Pinia auth store, сохранение токена в `localStorage`, выход и защищённые маршруты Vue Router. Возможности менеджера задач SIS 5 сохранены.

```powershell
cd "sis 5"
npm install
npm run dev
```

Демо-вход: `emilys` / `emilyspass` (нужен интернет). Понятное объяснение кода, соответствие требованиям и сценарий защиты: [README проекта SIS 5 + SIS 6](sis%205/README.md).
