[English](#en) | [Русский](#ru)

<a id="en"></a>

# Support request routing system (thesis project)

The system receives support requests, detects their topic, creates a task in a tracker, notifies the team and replies to the customer in their own language.

**Current state:** only a frontend prototype is ready. There is no backend yet.

## What works now

- Request form: name, email, message.
- Field validation with Zod.
- Topic detection in the browser while the user types.
- A list of submitted requests with topic and confidence.

Requests are not sent anywhere and disappear when the page is reloaded.

## Getting started

Requires Node.js 20.19+ or 22.12+.

```bash
cd web
npm install
npm run dev
```

Build: `npm run build`.

## Structure

```
web/
├── package.json
├── vite.config.js            # Vite root is the demo folder
└── demo/
    ├── index.html
    └── src/
        ├── main.jsx                  # entry point
        ├── App.jsx                   # page with the form
        ├── components/
        │   └── SemanticFormDemo.jsx  # form and request list
        └── lib/
            ├── analyzeText.js        # topic detection
            ├── useSemanticForm.js    # hook on top of react-hook-form
            ├── SemanticField.jsx     # field with live analysis
            └── index.js              # exports
```

## How the topic is detected

1. `compromise` splits the text into words.
2. `fuse.js` fuzzy-matches them against the category dictionaries.
3. The category with the largest share of matches wins.

| Category    | Example words             |
| ----------- | ------------------------- |
| `finance`   | payment, invoice, refund  |
| `technical` | bug, error, crash         |
| `support`   | account, password, access |
| `general`   | no matches                |

## Prototype limitations

- English only.
- Dictionaries are small and hardcoded.
- The confidence value is inflated: it is the share of matches times 2.5 (capped at 100%), not a probability.
- No tests yet.

## Target architecture (not implemented yet)

```mermaid
flowchart LR
    W[Web form] --> API[API in Go]
    S[Email and chats] --> IN[Intake in Go]
    API --> MQ[(RabbitMQ)]
    IN --> MQ
    MQ --> C[Classifier]
    C --> MQ
    MQ --> R[Rules]
    R --> MQ
    MQ --> T[Connectors: Linear, Jira, Notion]
    MQ --> N[Notifications: Telegram, Slack, email]
```

Storage: PostgreSQL, Redis, object storage.

## First version plan

Goal: form → API → PostgreSQL → RabbitMQ → classifier → rule → Telegram.

- [x] Move the frontend to `web/`
- [x] Simplify the demo
- [ ] Docker Compose: PostgreSQL, RabbitMQ, Redis
- [ ] Go API: `POST /messages`
- [ ] Database migrations
- [ ] Outbox and publishing to the queue
- [ ] Classifier
- [ ] Rules
- [ ] Telegram notification
- [ ] Connect the form to the API

---

<a id="ru"></a>

# Система маршрутизации обращений (дипломный проект)

Система принимает обращения в поддержку, определяет их тему, создаёт задачу в трекере, уведомляет команду и отвечает клиенту на его языке.

**Текущее состояние:** готов только прототип фронтенда. Бэкенда пока нет.

## Что работает сейчас

- Форма обращения: имя, email, текст.
- Проверка полей через Zod.
- Определение темы прямо в браузере, пока пользователь печатает.
- Список отправленных обращений с темой и уверенностью.

Обращения никуда не отправляются и исчезают после перезагрузки страницы.

## Запуск

Нужен Node.js 20.19+ или 22.12+.

```bash
cd web
npm install
npm run dev
```

Сборка: `npm run build`.

## Структура

```
web/
├── package.json
├── vite.config.js            # корень Vite — папка demo
└── demo/
    ├── index.html
    └── src/
        ├── main.jsx                  # точка входа
        ├── App.jsx                   # страница с формой
        ├── components/
        │   └── SemanticFormDemo.jsx  # форма и список обращений
        └── lib/
            ├── analyzeText.js        # определение темы
            ├── useSemanticForm.js    # хук поверх react-hook-form
            ├── SemanticField.jsx     # поле с живым анализом
            └── index.js              # экспорты
```

## Как определяется тема

1. `compromise` разбивает текст на слова.
2. `fuse.js` нечётко сравнивает их со словарями категорий.
3. Побеждает категория с наибольшей долей совпадений.

| Категория   | Примеры слов              |
| ----------- | ------------------------- |
| `finance`   | payment, invoice, refund  |
| `technical` | bug, error, crash         |
| `support`   | account, password, access |
| `general`   | совпадений нет            |

## Ограничения прототипа

- Понимает только английский.
- Словари маленькие и записаны в коде.
- Показатель уверенности завышен: это доля совпадений, умноженная на 2,5 (не больше 100%), а не вероятность.
- Тестов пока нет.

## Целевая архитектура (ещё не реализована)

```mermaid
flowchart LR
    W[Веб-форма] --> API[API на Go]
    S[Почта и чаты] --> IN[Intake на Go]
    API --> MQ[(RabbitMQ)]
    IN --> MQ
    MQ --> C[Классификатор]
    C --> MQ
    MQ --> R[Правила]
    R --> MQ
    MQ --> T[Коннекторы: Linear, Jira, Notion]
    MQ --> N[Уведомления: Telegram, Slack, email]
```

Хранение: PostgreSQL, Redis, объектное хранилище.

## План первой версии

Цель: форма → API → PostgreSQL → RabbitMQ → классификатор → правило → Telegram.

- [x] Перенести фронтенд в `web/`
- [x] Упростить демо
- [ ] Docker Compose: PostgreSQL, RabbitMQ, Redis
- [ ] API на Go: `POST /messages`
- [ ] Миграции базы
- [ ] Outbox и публикация в очередь
- [ ] Классификатор
- [ ] Правила
- [ ] Уведомление в Telegram
- [ ] Подключить форму к API
