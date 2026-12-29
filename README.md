# Vowly

**Новый чат:** [текущее состояние](docs/vowly/STATE.md) · [как работать из ChatGPT и облака](docs/vowly/CLOUD.md) · [принятые решения](docs/vowly/DECISIONS.md) · [пути кода и проверок](docs/vowly/ARCHITECTURE.md) · [правила](AGENTS.md).

Конструктор свадебных приглашений на Next.js и PostgreSQL. Основной путь: **витрина → /create → /builder/[siteId] → публикация → /wedding/[slug]**. В редакторе меняют содержание и дизайн, управляют списком гостей и ответами. Начать можно без регистрации. [Вход через Яндекс ID или почту](docs/guest-access.md) привязывает анонимные проекты этого браузера к аккаунту. [Публикация, премиум и проверка доступа](docs/vowly/premium.md).

## Рабочая копия

- Репозиторий: [wedding-builder](https://github.com/ignatyev335-dotcom/wedding-builder). Для работы с Codex открывайте папку `C:\Vowly` целиком. Не копируйте исходники поверх рабочей папки.
- Перед правками: `git status -sb`, `git fetch origin --prune`, `git branch -vv`. Сверяйте **текущую** ветку с её одноимённой веткой на GitHub. Если локально нет своих изменений, `git pull --ff-only`. Если история разошлась, сначала разберите различия.
- [Студия 2.0: техническое задание и приёмка](docs/vowly/studio-v2.md). Ветка разработки `studio-v2`, резервная копия до перехода `legacy/builder-before-studio-v2`. После выпуска продолжать от актуальной `main`. Деплой на `parazovet.ru` запускается только из `main`.

## Локальный запуск

Нужны Node.js 22.15+ (рекомендуется актуальная LTS), npm и PostgreSQL. Установите зависимости через `npm ci`.

- **Windows:** если установлен PostgreSQL 18, `npm run dev` без специальной переменной поднимает локальный экземпляр на `127.0.0.1:55432`, в каталоге `.local-postgres`.
- **macOS/Linux или свой PostgreSQL на Windows:** подготовьте отдельную локальную БД `wedding_builder` и передайте её адрес через `VOWLY_LOCAL_DATABASE_URL` именно в среде оболочки. Адрес должен указывать на локальный PostgreSQL, а не на туннель к удалённой БД.

```bash
export VOWLY_LOCAL_DATABASE_URL='postgresql://vowly:password@127.0.0.1:5432/wedding_builder?schema=public'
npm run dev
```

В PowerShell вместо `export` используйте `$env:VOWLY_LOCAL_DATABASE_URL = 'postgresql://…'`. Откройте `http://127.0.0.1:3000`. Развёртывание применяет проверенные миграции к выбранной локальной БД. `npm run dev:stable` создаёт отдельную локальную production-сборку без DevTools. Переменные интеграций перечислены в [шаблоне окружения](.env.example); не коммитьте свои значения.

## Проверки

```bash
npm test
npm run lint
npm run typecheck
npm run build
```

Тесты с реальным PostgreSQL запускаются на отдельной временной базе: задайте `VOWLY_TEST_PG_BIN` каталогом с `initdb`, `postgres` и `pg_ctl`. Браузерные проверки в `scripts/studio-*-smoke.mjs` работают через Playwright; сценарии с записью разрешены только на loopback с выделенной тестовой базой. См. [проверки студии](tests/studio-launch.md).

## Где что лежит

- `src/features/landing`: главная, примерка и конверт. `src/app/create`: создание без регистрации. `src/app/dashboard`: кабинет. `src/features/admin`: админка (учебный режим `/admin/demo`, настоящая панель `/admin` защищена отдельно).
- `src/app`: страницы и HTTP API; `src/features/studio`: основной редактор.
- `src/features/constructor`: настройки, сохранение и показ приглашений; `src/features/wedding` и `src/features/guests`: публикация и ответы.
- `prisma`: схема PostgreSQL и история миграций. Историю не переписываем и не заменяем миграции командой `db push`.
- [Шаблоны и фото](docs/vowly/style-mixer.md) · [Доступ гостей](docs/guest-access.md) · [Обслуживание и границы текущей версии](docs/vowly/maintenance.md).

Для выпуска добавляйте в коммит проверенные файлы, а не весь рабочий каталог. Для parazovet.ru действует [порядок GitHub Actions → VPS](deploy/OPERATIONS.md). При отличиях в Prisma автоматическое переключение блокируется до отдельной проверки. Исторические инструкции Vercel не описывают рабочий выпуск.
