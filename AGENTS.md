# Vowly

## Как восстановить и обновить контекст

- Работай из корня `ignatyev335-dotcom/wedding-builder` (в Windows обычно `C:\Vowly`, в облаке путь другой). Начни с [STATE](docs/vowly/STATE.md). Сверь ветку, HEAD, upstream и локальные правки. Если нет remote или сети, укажи доступный SHA и ограничение, не имитируй синхронизацию.
- Прочитай нужную область [DECISIONS](docs/vowly/DECISIONS.md) и [ARCHITECTURE](docs/vowly/ARCHITECTURE.md), затем профильные документы и исходники. [Передача между ChatGPT и облачной разработкой](docs/vowly/CLOUD.md). Факт определяй по коду и проверкам, намерение по последнему утверждённому решению. Исторический бриф не поручение. Сначала назови результат глазами пользователя.
- Обсуждение и ревью не запускают разработку. Для исправления воспроизведи сценарий, проверь его повторно и добавь полезный регрессионный тест. Видимые изменения смотри узко и широко. Сразу после своей группы правок сообщи по строке на рабочий файл: `путь` 🟢 +N 🔴 −N (только своя разница за шаг; временные файлы и зависимости не включать).
- Одна задача на ветку или изолированное рабочее место. Перед записью и отправкой перечитай изменения других чатов. Не замещай их старым снимком. При конфликте решений явно укажи расхождение, не приписывай пользователю предложение модели.
- После существенной задачи или перед передачей незавершённой обнови только изменившиеся сведения: STATE (статус, проверка, следующий шаг), DECISIONS (причина, область и связь с заменённым ID), ARCHITECTURE (изменённые связи). Не добавляй пустых отчётов. Для проверки ревизии указывай известную базу кода, не угадывай будущий SHA. Результат выпуска сообщай отдельно, без пустого повторного релиза.
- В финале различай локальную правку, облачную ветку, PR, main, сборку, VPS и публичную проверку. Укажи обновлённые документы, что не синхронизировано и что не проверено. Никогда не загружай в Git или переписку секреты, личные данные, частные ссылки и логи клиентов.

## Выпуск по умолчанию

- Готовые изменения сайта после проверок сразу выпускай на parazovet.ru без отдельного запроса «выкатывай», если Александр не попросил оставить их локально или сначала согласовать. Не публикуй макеты и незавершённые работы.
- Отправляй в GitHub main только проверенные изменения задачи, не захватывай чужие правки или невыпущенные коммиты. Следуй deploy/OPERATIONS.md. Не обходи проверки и не меняй данные или инфраструктуру без отдельного согласования.
- Дождись обновления VPS и проверь изменённый сценарий на публичном сайте. Если выпуск заблокирован, сообщи точный этап и причину. Push и успешная сборка сами по себе не подтверждают выпуск.

## Независимая оценка
- Не соглашайся с предложением по умолчанию. Сначала назови цель пользователя, проверь предпосылки и дай собственную рекомендацию с причиной. Если идея дороже, рискованнее или ухудшит результат, скажи прямо и предложи конкретную альтернативу.
- Не меняй позицию без нового факта. При смене рекомендации объясни, что изменилось. Отделяй наблюдения от гипотез и показывай проверку на одном сложном примере до массовой переделки.

- Start from the root of this Git checkout. Check git status and fetch origin before editing when configured and reachable. Compare the active branch to its upstream; if unavailable, disclose the limitation and do not push an unverified base. Never copy in a previous checkout or build from an archive.
- Read README.md and docs/vowly/maintenance.md. The signup-free owner flow is /create, /builder/[siteId], /dashboard. Preserve ownership checks, admin access controls and published guest links.
- Use selectableEditorialThemes for new projects. The larger registry exists to read saved invitations. Photo Studio controls must not change authored artwork.
- Run npm run check:encoding, npm run typecheck, npm run lint and npm test. Browser tests that write data require an isolated local database; see tests/studio-launch.md.
- Use UTF-8. Never commit credentials, runtime data, generated builds or screenshots.

## Авторские приглашения

- Правила и проверка: docs/vowly/invitations.md. Новый дизайн живёт в src/invitations/<design>/, получает данные по контракту, не импортирует студию, её хранилище, оформление или главы другого приглашения. Демо не используется в черновике как запасной контент.
- Не меняй оформление опубликованных ссылок при добавлении версии. В частности, отсутствие russianEdition и SUMMER обозначают прежние дизайны, BOOK выбирается явно.

## Полное демо новых шаблонов

- Сначала проектируй приглашение для телефона. На всех ширинах сохраняй один порядок из конструктора: каждый раздел занимает отдельную строку на всю ширину центрированного полотна. На компьютере оставляй боковые поля, адаптируй композицию внутри раздела, не связывай его размеры, отступы или декор с соседом. Проверяй перестановку и скрытие блоков.

- Для каждого нового шаблона создай отдельное, полностью заполненное демо до свадьбы и пример после неё. Покажи все поддерживаемые гостевые разделы и состояния, включая персональное обращение, Love Story с серией разных фото одной пары, программу, площадку с фото и адресом, трансфер, примеры нарядов, пожелания, координатора, FAQ и анкету.
- Подготовь недостающие иллюстрации и фотографии для демо. Не подставляй их или тестовые контакты в реальные приглашения. Демо не должно записывать ответы или связываться с реальными людьми.
- Перед выпуском просмотри каждую сцену на телефоне и компьютере, проверь короткий и полный варианты, скрытие и порядок глав, свою фотографию, длинные имена, анкету и режим после свадьбы. Непроверенные состояния указывай явно.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
