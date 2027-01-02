# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local de solo lectura sin conexión

## Descripción general

`dsh-gongwen-word-check` es un plugin local de solo lectura para DeepSeek Harness (DSH) orientado a secretarías, redactores y revisores de documentos oficiales. Lee uno o más registros documentales (JSON, YAML, CSV o TSV) y evalúa cada fila con el conjunto de reglas `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) para detectar discrepancias por fila y columna en números de documento, fechas de emisión, tipos documentales, destinatarios principales, longitud de título, duplicados y marcadores de plantilla residuales.

![Tarjeta de herramienta de dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Inicio rápido

1. Instala el plugin:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Habilítalo en tu perfil (usa `rules/gongwen-word-check.yaml` por defecto):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Verifica el registro y ejecuta el ejemplo incluido (ejecuta `pnpm run build` antes si instalas desde el código fuente):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

El ejemplo `samples/quickstart/input/GW-001-unsafe.json` produce `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` y `skipped: 1`. Para desinstalar: `dsh plugin --profile <name> remove dsh-gongwen-word-check`. Si exportas desde Excel o WPS, guarda como **CSV UTF-8**.

## Capacidades principales

- **Auditoría de 7 reglas basada en datos**: Verifica corchetes hexagonales en el número de documento (`GW-001`), fechas analizables (`GW-002`), lista de tipos documentales (`GW-003`), destinatario principal (`GW-004`), límite de longitud del título (`GW-005`), duplicados intra y entre archivos (`GW-006`) y marcadores de plantilla (`GW-007`).
- **Ingesta multiformato de solo lectura**: Admite JSON, YAML, CSV y TSV mediante `file`, `files` o `material` sin modificar los archivos originales.
- **Omisiones explícitas y guardia de citas**: `GW-003` incluye una lista `docKinds` vacía por defecto y se informa en `skipped` hasta configurarse; en carga se validan citas y el tope de severidad (`warn` / `info`).
- **Interfaz Web y skill**: Incluye tarjeta de herramienta Web (`./client`), la skill `gongwen-word-check` y el comando `/gongwen`.

## Cómo funciona

Ejecuta una evaluación determinista en memoria y devuelve `issues`, `skipped`, `clean`, `execution` y `warnings` estructurados, con opción de renderizar Markdown o exportar SARIF.

![Diagrama de flujo de dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Comandos, herramientas e interfaz

- **Herramienta**: `gongwen_word_check` (`file`, `files`, `material`; referencia completa en [docs/configuration.md](docs/configuration.md)).
- **Skill y comando**: Registra `gongwen-word-check` y `/gongwen` en perfiles compatibles.
- **UI**: Tarjeta Web vía `./client` y notas detalladas en [docs/DETAIL.md](docs/DETAIL.md).

## Configuración

Las claves principales son `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` y `maxMaterialBytes`. Consulta [docs/configuration.md](docs/configuration.md) para el esquema completo.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Plugin ESM local de solo lectura (`network: false`, `writes: []`), sin tráfico de red ni escritura en disco.
- **Alcance**: Revisa únicamente campos de texto del registro, no la maquetación física del documento (tipografía, márgenes, sellos) ni puntuación; los hallazgos son apoyo para revisión humana.
- **Valores locales por defecto**: El límite de 60 caracteres de `GW-005` es un valor local y no de GB/T 9704-2012; `GW-007` excluye deliberadamente `某` para evitar falsos positivos en títulos reservados.

## Compatibilidad

- **Host y entorno**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` y `pnpm@11.28.5`.
- **Historial**: Consulta [docs/compatibility.md](docs/compatibility.md) y [CHANGELOG.md](CHANGELOG.md).

## Extensiones y uso avanzado

- **Reglas personalizadas**: Copia `rules/gongwen-word-check.yaml` y apunta `rulesFile` a tu archivo YAML.
- **Duplicados entre archivos y CI**: Pasa varios registros en `files` para `GW-006` o exporta SARIF a tu pipeline CI.

## FAQ

**¿Por qué una fecha con numerales chinos genera una advertencia?**
`GW-002` sigue GB/T 9704-2012 7.3.5.4 y analiza fechas con dígitos arábigos (`2026-03-15`, etc.). Puedes normalizarlas o desactivar la regla con `disabledRules`.

**¿`GW-003` pasa en silencio si `docKinds` está vacío?**
No; se registra explícitamente en `skipped` con el motivo correspondiente.

**¿Admite archivos Excel o Word directamente?**
Lee directamente JSON, YAML, CSV y TSV; exporta primero Excel/Word a CSV/TSV UTF-8.

## Ecosistema e interoperabilidad

Forma parte de la familia de plugins DeepSeek Harness de PerryLink y se complementa con `dsh-gongwen-flow-check`. Consulta el catálogo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` ejecuta comprobación de tipos, pruebas unitarias, `check:client`, `check:citations`, sincronización de README, verificación autocontenida y lockfile. Licencia [Apache-2.0](LICENSE).
