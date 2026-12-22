# react-semantic-form

React-библиотека, которая добавляет **семантический анализ текста** поверх [react-hook-form](https://react-hook-form.com/). Пока пользователь печатает сообщение в поле формы, библиотека на лету определяет, к какой теме оно относится (финансы, техническая проблема, поддержка аккаунта или «общее»), и показывает результат под полем. Это удобно, например, для автоматической маршрутизации обращений в нужный отдел.

Обычная валидация (длина, формат email и т. д.) остаётся на `zod`, а NLP-анализ работает рядом с ней и не мешает.

---

## Содержание

1. [Как это работает](#как-это-работает)
2. [Установка и запуск](#установка-и-запуск)
3. [Быстрый старт](#быстрый-старт)
4. [API](#api)
   - [`useSemanticForm`](#usesemanticformoptions)
   - [`SemanticField`](#semanticfield)
   - [`analyzeText`](#analyzetexttext)
5. [Категории и ключевые слова](#категории-и-ключевые-слова)
6. [Как считается результат](#как-считается-результат)
7. [Демо-приложение](#демо-приложение)
8. [Структура проекта](#структура-проекта)
9. [Ограничения и подводные камни](#ограничения-и-подводные-камни)

---

## Как это работает

Под капотом три части:

| Часть             | Что делает                                                                                                        |
| ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| `analyzeText`     | Чистая функция: берёт строку, возвращает категорию, уверенность, оценки по категориям и найденные ключевые слова. |
| `useSemanticForm` | Хук-обёртка над `useForm` из react-hook-form с подключённым `zod`-резолвером и доп. методами для семантики.       |
| `SemanticField`   | Готовый компонент-textarea, который сам показывает панель «Live semantic analysis» под полем.                     |

Для разбора текста используются:

- **[compromise](https://github.com/spencermountain/compromise)** — лёгкий NLP: выделяет из текста существительные, глаголы и отдельные термы.
- **[fuse.js](https://www.fusejs.io/)** — нечёткий поиск: сопоставляет эти слова со словарями ключевых слов категорий. Благодаря этому опечатки и близкие формы слов тоже находятся (например, `paymnet` → `payment`).
- **zod** + **@hookform/resolvers** — обычная схема валидации.

Всё работает **на клиенте**, без запросов к серверу и без внешних API.

---

## Установка и запуск

Пакет называется `react-semantic-form` (версия `1.0.0`). В `package.json` он пока не опубликован в npm: точка входа — `./src/lib/index.js`, то есть библиотеку подключают прямо из исходников.

```bash
# 1. Установить зависимости
npm install

# 2. Запустить демо-приложение (Vite)
npm run dev

# 3. Собрать демо
npm run build

# 4. Посмотреть собранную версию
npm run preview
```

### Зависимости

```
react, react-dom            ^18.3.1
react-hook-form             ^7.53.0
zod                         ^3.23.8
@hookform/resolvers         ^3.9.0
compromise                  ^14.14.0
fuse.js                     ^7.0.0
```

Dev: `vite ^5.4.1`, `@vitejs/plugin-react ^4.3.1`.

### Использование в своём проекте

Пока библиотека не в npm, самый простой способ — скопировать папку `src/lib/` в свой проект и установить те же зависимости. Дальше импортируйте из `index.js`:

```js
import { useSemanticForm, SemanticField, analyzeText } from './lib'
```

---

## Быстрый старт

Минимальная форма с семантическим полем:

```jsx
import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { useSemanticForm, SemanticField } from './lib'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Please enter a valid email'),
  message: z.string().min(10, 'Please describe your issue (min 10 characters)'),
})

export function SupportForm() {
  const form = useSemanticForm({
    schema,
    semanticFields: ['message'],
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = form

  const onSubmit = (data) => {
    // Анализ итогового текста, например для маршрутизации тикета
    const result = form.analyzeField(data.message)
    console.log('Отправить в отдел:', result.category, result.confidence)
    reset()
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <input placeholder="Name" {...register('name')} />
        {errors.name && <p>{errors.name.message}</p>}

        <input type="email" placeholder="Email" {...register('email')} />
        {errors.email && <p>{errors.email.message}</p>}

        {/* Поле с живым анализом */}
        <SemanticField
          name="message"
          label="Describe your issue"
          rows={5}
          placeholder="My payment didn't go through"
        />

        <button type="submit">Submit</button>
      </form>
    </FormProvider>
  )
}
```

> **Важно:** `SemanticField` берёт форму через `useFormContext()`, поэтому форма **обязательно** должна быть обёрнута в `<FormProvider {...form}>`.

---

## API

### `useSemanticForm(options)`

Хук, который создаёт форму react-hook-form с `zod`-валидацией и добавляет семантические возможности.

**Параметры (`options`):**

| Параметр           | Тип                           | Обязательный            | Описание                                                                           |
| ------------------ | ----------------------------- | ----------------------- | ---------------------------------------------------------------------------------- |
| `schema`           | `ZodSchema`                   | да                      | Zod-схема формы. Передаётся в `zodResolver`.                                       |
| `semanticFields`   | `string[]`                    | нет (по умолчанию `[]`) | Имена полей, для которых разрешён семантический анализ в `getSemanticResult`.      |
| `onSemanticResult` | `(fieldName, result) => void` | нет                     | Колбэк, вызывается каждый раз при вычислении результата через `getSemanticResult`. |

**Возвращает** всё, что возвращает `useForm()` (`register`, `handleSubmit`, `reset`, `formState`, `control` и т. д.), плюс:

| Поле                           | Тип                                  | Описание                                                                                                        |
| ------------------------------ | ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `semanticResults`              | `Record<string, AnalysisResult>`     | Последние результаты анализа по именам полей.                                                                   |
| `getSemanticResult(fieldName)` | `(string) => AnalysisResult \| null` | Анализирует текущее значение поля. Вернёт `null`, если поля нет в `semanticFields` или текст короче 8 символов. |
| `analyzeField`                 | `(text: string) => AnalysisResult`   | Прямая ссылка на `analyzeText`. Удобно вызывать в `onSubmit`.                                                   |

Пример с колбэком:

```jsx
const form = useSemanticForm({
  schema,
  semanticFields: ['message'],
  onSemanticResult: (field, result) => {
    console.log(`Поле ${field}: ${result.category}`)
  },
})
```

---

### `SemanticField`

Готовое многострочное поле (`<textarea>`) с подключением к react-hook-form и панелью живого анализа.

**Props:**

| Prop          | Тип      | По умолчанию | Описание                                   |
| ------------- | -------- | ------------ | ------------------------------------------ |
| `name`        | `string` | —            | Имя поля в форме (то же, что в схеме zod). |
| `label`       | `string` | —            | Подпись над полем.                         |
| `rows`        | `number` | `5`          | Количество строк textarea.                 |
| `placeholder` | `string` | —            | Плейсхолдер.                               |

**Что отображается:**

- сам textarea (рамка краснеет при ошибке валидации, текст ошибки показывается под полем);
- как только в поле больше 8 символов, появляется панель **Live semantic analysis**:
  - бейдж с названием отдела и процентом уверенности;
  - три полоски с оценками по каждой категории;
  - до 8 найденных ключевых слов («Matched keywords»).

Цвета категорий: finance — зелёный, technical — синий, support — оранжевый, general — фиолетовый.

Стили сейчас задаются inline-объектом прямо в компоненте. Чтобы поменять внешний вид, правьте объект `styles` и `CATEGORY_META` в `SemanticField.jsx`.

---

### `analyzeText(text)`

Чистая функция, не зависит от React. Можно использовать отдельно, на сервере или в любом другом коде.

```js
import { analyzeText } from './lib'

const result = analyzeText("My payment didn't go through, please refund me")
```

**Возвращает объект `AnalysisResult`:**

| Поле              | Тип                                                  | Описание                                                                       |
| ----------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| `category`        | `'finance' \| 'technical' \| 'support' \| 'general'` | Итоговая категория. `general`, если ни одна не набрала больше 20%.             |
| `confidence`      | `number` (0–1)                                       | Уверенность в категории.                                                       |
| `scores`          | `{ finance, technical, support }`                    | Нормализованные оценки; в сумме дают 1 (или все 0, если совпадений нет).       |
| `matchedKeywords` | `{ word: string, category: string }[]`               | Уникальные ключевые слова, которые хорошо совпали (качество совпадения > 0.5). |
| `nouns`           | `string[]`                                           | Существительные, найденные в тексте.                                           |
| `verbs`           | `string[]`                                           | Глаголы, найденные в тексте.                                                   |

Пример результата (значения приблизительные):

```js
{
  category: 'finance',
  confidence: 1,
  scores: { finance: 0.8, technical: 0.1, support: 0.1 },
  matchedKeywords: [
    { word: 'payment', category: 'finance' },
    { word: 'refund',  category: 'finance' },
  ],
  nouns: ['payment'],
  verbs: ['go through', 'refund']
}
```

---

## Категории и ключевые слова

Словари лежат в константе `CATEGORY_KEYWORDS` в `src/lib/analyzeText.js`:

- **finance** — payment, pay, paid, billing, invoice, refund, charge, transaction, subscription, price, fee, cost, receipt, bank, credit, debit, purchase, order
- **technical** — bug, error, crash, broken, fix, issue, glitch, fail, not working, slow, down, outage, server, login failed, cannot login, reset, loading
- **support** — help, account, password, access, blocked, locked, profile, settings, notification, email, username, sign in, sign up, verification, two factor

### Как добавить или изменить категорию

1. Добавьте слова в `CATEGORY_KEYWORDS`. Для каждой категории автоматически создаётся свой поисковик `Fuse`.
2. Если добавляете **новую** категорию, нужно ещё обновить места, где перечислены три текущие категории:
   - объекты `scores` и `normalizedScores` в `analyzeText` (там захардкожены `finance`, `technical`, `support`);
   - `CATEGORY_META` в `SemanticField.jsx` (название и цвет);
   - `CATEGORY_COLORS` в демо, если используете его.

Чувствительность нечёткого поиска регулируется параметром `threshold: 0.35` в настройках `Fuse` (0 — только точное совпадение, 1 — совпадёт почти всё).

---

## Как считается результат

Пошагово, что делает `analyzeText`:

1. **Токенизация.** С помощью `compromise` из текста берутся существительные, глаголы и все термы. К ним добавляется ещё и весь текст целиком; дубликаты убираются.
2. **Нечёткий поиск.** Каждый токен прогоняется через `Fuse` каждой категории. Берётся лучшее совпадение; его вес — `1 - score` (чем ближе к точному совпадению, тем ближе к 1).
3. **Накопление.** Веса складываются в `scores` по категориям. Если вес лучшего совпадения > 0.5, слово попадает в `matchedKeywords`.
4. **Нормализация.** Оценки делятся на сумму, чтобы получить доли (0–1). Если совпадений нет, все оценки равны 0.
5. **Категория.** Побеждает категория с максимальной долей, но только если она больше 0.2. Иначе результат — `general`.
6. **Уверенность.** `confidence = min(максимальная_доля × 2.5, 1)`.

---

## Демо-приложение

Запускается через `npm run dev` (корень Vite — папка `demo`). В нём две вкладки:

- **Classic Form** — обычная форма на react-hook-form + zod (имя, email, тема, сообщение от 20 символов). Нужна для сравнения.
- **Semantic Form** — форма обращения с `SemanticField`. Под полем идёт живой анализ, а после отправки тикет попадает в список «Routed tickets» с определённой категорией и уверенностью.

Попробуйте ввести в поле сообщения:

- `My payment didn't go through` → finance
- `The app keeps crashing` → technical
- `I forgot my password and my account is locked` → support

---

## Структура проекта

```
teza/
├── package.json            # зависимости, скрипты, main -> src/lib/index.js
├── vite.config.js          # Vite, root = ./demo
├── src/
│   └── lib/                # ← сама библиотека
│       ├── index.js            # публичные экспорты
│       ├── analyzeText.js      # NLP-анализ текста
│       ├── useSemanticForm.js  # хук поверх react-hook-form
│       └── SemanticField.jsx   # поле с живой панелью анализа
└── demo/                   # демо-приложение
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx                       # вкладки Classic / Semantic
        └── components/
            ├── ClassicForm.jsx
            └── SemanticFormDemo.jsx
```

---

## Ограничения и подводные камни

Это стоит знать до использования:

- **Только английский язык.** Словари ключевых слов и модель `compromise` рассчитаны на английский. Русский текст будет определяться как `general`, пока вы не добавите русские слова (и, вероятно, не замените `compromise`).
- **Словари небольшие и зашиты в код.** Результат — эвристика на ключевых словах, а не настоящая языковая модель. Для серьёзной маршрутизации слова нужно расширять под вашу предметную область.
- **Разные пороги длины.** `SemanticField` показывает анализ при длине текста **больше 8** символов, а `getSemanticResult` в хуке возвращает результат при длине **не меньше 8**. На практике разница в один символ.
- **`getSemanticResult` вызывает `setState`.** Внутри хука он обновляет `semanticResults`, поэтому его нельзя вызывать прямо в теле рендера компонента, иначе можно получить бесконечный цикл перерисовок. Вызывайте его в обработчиках или эффектах. Если нужен только результат без состояния, используйте `analyzeField(text)` или `analyzeText(text)`.
- **Не опубликована в npm.** В `package.json` нет сборки библиотеки, поле `main` указывает на исходники (`.js` и `.jsx`). Для использования в другом проекте нужен сборщик с поддержкой JSX (Vite, webpack и т. д.), либо копирование `src/lib/`.
- **Нет TypeScript-типов.** Типы в этой документации приведены для описания контракта.
- **Стили inline.** Нет CSS-классов или темизации; менять внешний вид нужно прямо в коде компонента.
- **Нет лицензии.** В проекте не указана лицензия: если собираетесь распространять код, добавьте поле `license` в `package.json` и файл `LICENSE`.
