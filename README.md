# HR Management System

## Вимоги до системи
- Node.js
- MongoDB

## Налаштування проекту

1. Клонуйте репозиторій:
```bash
git clone <repository-url>
cd viddil_kadriv
```

2. Встановіть залежності:
```bash
npm install
```

3. Створіть файл `.env` в корені проекту з наступними змінними:
```env
MONGODB_URI=mongodb://localhost:27017/viddil_kadriv
SESSION_SECRET=your_secret_key
PORT=3000
```

4. Переконайтесь, що MongoDB запущено на вашій системі

5. Запустіть проект:
```bash
# Для розробки (з автоматичним перезавантаженням)
npm run dev

# Для production
npm start
```

## Структура проекту

```
├── app.js                 # Головний файл додатку
├── models/               # Моделі даних (Mongoose schemas)
├── routes/              # Маршрути (Controllers)
├── views/               # Шаблони EJS
├── public/             # Статичні файли
└── middleware/         # Middleware функції
```

## Основний функціонал

- Управління співробітниками (CRUD операції)
- Управління відділами
- Управління проектами
- Пошук по співробітниках, відділах та проектах
- Аналітика та звіти

## Технології

- Express.js
- MongoDB з Mongoose
- EJS templating
- Bootstrap (для стилізації)
