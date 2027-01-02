# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Локальный офлайн-плагин только для чтения

## Обзор

`dsh-gongwen-word-check` — локальный офлайн-плагин только для чтения для DeepSeek Harness (DSH), предназначенный для секретариатов, составителей и рецензентов официальных документов. Он читает один или несколько реестров документов (JSON, YAML, CSV или TSV) и проверяет каждую строку по набору правил `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`), выявляя расхождения по формату номера документа, дате издания, перечню видов документов, основному адресату, длине заголовка, дубликатам номеров и остаточным шаблонам-заполнителям.

![Карточка инструмента dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Быстрый старт

1. Установите плагин:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Включите его в патче профиля (по умолчанию используется `rules/gongwen-word-check.yaml`):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Проверьте регистрацию и запустите встроенный пример (при установке из исходников сначала выполните `pnpm run build`):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

Пример `samples/quickstart/input/GW-001-unsafe.json` возвращает `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` и `skipped: 1`. Удаление: `dsh plugin --profile <name> remove dsh-gongwen-word-check`. При экспорте из Excel или WPS сохраняйте файл как **CSV UTF-8**.

## Основные возможности

- **Проверка реестра по 7 правилам**: Проверка шестиугольных скобок (`GW-001`), даты издания (`GW-002`), списка видов документов (`GW-003`), основного адресата (`GW-004`), лимита длины заголовка (`GW-005`), дубликатов номеров внутри и между файлами (`GW-006`) и шаблонных заполнителей (`GW-007`).
- **Многоформатное чтение без изменений**: Принимает JSON, YAML, CSV и TSV через `file`, `files` или `material`, не изменяя исходные файлы.
- **Явный отчёт о пропусках и контроль цитат**: `GW-003` поставляется с пустым списком `docKinds` и явно фиксируется в `skipped` до настройки; при загрузке проверяются ссылки и потолок серьёзности (`warn` / `info`).
- **Веб-карточка и навык**: Включает карточку Web UI (`./client`), навык `gongwen-word-check` и команду `/gongwen`.

## Как это работает

Плагин выполняет детерминированную проверку в памяти и возвращает структурированные `issues`, `skipped`, `clean`, `execution` и `warnings` с возможностью рендера Markdown или экспорта в SARIF.

![Схема работы dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Команды, инструменты и интерфейс

- **Инструмент**: `gongwen_word_check` (`file`, `files`, `material`; подробнее в [docs/configuration.md](docs/configuration.md)).
- **Навык и команда**: Регистрирует `gongwen-word-check` и `/gongwen` в поддерживаемых профилях.
- **UI**: Веб-карточка через `./client`; дополнительные заметки см. в [docs/DETAIL.md](docs/DETAIL.md).

## Конфигурация

Основные ключи конфигурации: `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` и `maxMaterialBytes`. Полная схема приведена в [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Границы безопасности, права и известные ограничения

- **Права**: Локальный ESM-плагин только для чтения (`network: false`, `writes: []`) без сетевых запросов и записи на диск.
- **Область проверки**: Проверяются только текстовые поля реестра, а не вёрстка документа (шрифты, поля, печати) или пунктуация; результаты предназначены только для ручной проверки.
- **Локальные значения по умолчанию**: Лимит в 60 символов для `GW-005` является локальной настройкой, а не требованием GB/T 9704-2012; `GW-007` намеренно исключает `某`, чтобы не вызывать ложных срабатываний на обезличенных заголовках.

## Совместимость

- **Хост и среда**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` и `pnpm@11.28.5`.
- **Матрица**: См. [docs/compatibility.md](docs/compatibility.md) и [CHANGELOG.md](CHANGELOG.md).

## Расширения и продвинутое использование

- **Собственные правила**: Скопируйте `rules/gongwen-word-check.yaml` и укажите путь через `rulesFile`.
- **Межфайловые дубликаты и CI**: Передавайте несколько реестров через `files` для `GW-006` или экспортируйте SARIF в CI.

## FAQ

**Почему дата китайскими числительными вызывает предупреждение?**
`GW-002` следует GB/T 9704-2012 7.3.5.4 и разбирает даты арабскими цифрами (`2026-03-15` и т. д.). Приведите формат к единому виду или отключите правило через `disabledRules`.

**Пройдёт ли `GW-003` молча, если `docKinds` пуст?**
Нет. Правило будет явно указано в `skipped` с пояснением причины.

**Можно ли передавать файлы Excel или Word напрямую?**
Напрямую поддерживаются JSON, YAML, CSV и TSV; предварительно экспортируйте Excel/Word в UTF-8 CSV/TSV.

## Экосистема и совместимость с другими плагинами

Входит в семейство плагинов DeepSeek Harness от PerryLink и хорошо сочетается с `dsh-gongwen-flow-check`. Полный каталог см. в [docs/family.md](docs/family.md).

## Разработка и лицензия

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` запускает проверку типов, модульные тесты, `check:client`, `check:citations`, синхронизацию README, проверку автономности и lockfile. Лицензия [Apache-2.0](LICENSE).
