# dsh-gongwen-word-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Complemento local sin conexión de solo lectura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **8,571** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-gongwen-word-check); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Descripción general

`dsh-gongwen-word-check` es un complemento de solo lectura y sin conexión para DeepSeek Harness (DSH) dirigido a secretarios de oficina, redactores y revisores de documentos oficiales. Lee uno o varios registros de documentos oficiales (JSON, YAML, CSV o TSV) y evalúa cada fila con el conjunto de reglas integrado `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) para detectar discrepancias por fila y columna en números de documento, fechas de emisión, tipos documentales, destinatarios principales, longitud de título, números duplicados y marcadores de posición residuales.

![dsh-gongwen-word-check tool card screenshot](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Habilítalo en tu parche de perfil (usa `rules/gongwen-word-check.yaml` automáticamente):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Verifica el registro y ejecuta el ejemplo incluido (ejecuta primero `pnpm run build` para generar `lib/`):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

Resumen de salida esperado: `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` y `skipped: 1` (según `samples/quickstart/expected/result.json`). Para desinstalar, usa `dsh plugin --profile <name> remove dsh-gongwen-word-check`.

## Capacidades principales

- **Auditoría de registros basada en datos con 7 reglas**: Verifica corchetes hexagonales en números de documento (`GW-001`), fechas de emisión analizables (`GW-002`), tipos documentales configurados por la organización (`GW-003`), destinatarios principales (`GW-004`), umbral de longitud del título (`GW-005`), números duplicados dentro del registro o entre archivos (`GW-006`) y marcadores de posición de plantilla (`GW-007`).
- **Ingesta de solo lectura en varios formatos**: Acepta JSON, YAML, CSV o TSV mediante `file`, `files` o `material` en línea sin modificar los archivos de origen, devolviendo `warnings` no fatales de análisis junto con los hallazgos.
- **Omisiones explícitas y controles de citas**: `GW-003` se entrega con una lista vacía de tipos permitidos y se registra explícitamente en `skipped` en lugar de aprobarse en silencio; los controles de carga verifican cada cita de regla y limitan la severidad a `warn` o `info`.
- **Superficie completa 0.3.x**: Incluye una tarjeta de herramienta dedicada en la Web UI (`./client`), además de la habilidad `gongwen-word-check` y el comando `/gongwen` cuando el perfil activo los admite.

## Cómo funciona

El complemento realiza una coincidencia puramente determinista en memoria: tras analizar las filas del registro, evalúa el conjunto de reglas YAML versionado y devuelve los campos estructurados `issues`, `skipped`, `clean`, `execution` y `warnings`, con renderizado Markdown opcional (`output.render`) y exportación SARIF.

![dsh-gongwen-word-check boundary and flow diagram](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Comandos, herramientas e interfaz

- **Herramienta**: `gongwen_word_check` (admite `file`, `files` y `material`; las tablas completas de parámetros y reglas están en [docs/configuration.md](docs/configuration.md)).
- **Habilidad y comando**: Registra la habilidad `gongwen-word-check` y el comando `/gongwen` en los perfiles que exponen habilidades/comandos; la herramienta sigue siendo invocable directamente en perfiles mínimos.
- **Interfaz**: Proporciona una tarjeta de herramienta dedicada en la Web UI mediante `./client`. Hay notas de diseño adicionales en [docs/DETAIL.md](docs/DETAIL.md).

## Configuración

Las opciones principales incluyen `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` y `maxMaterialBytes`. Consulta [docs/configuration.md](docs/configuration.md) para ver el esquema completo, el catálogo de reglas y las referencias normativas.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Límites de seguridad, permisos y limitaciones conocidas

- **Permisos**: Complemento ESM puramente local y de solo lectura (`network: false`, `writes: []`) sin tráfico de red saliente, llamadas a modelos ni escritura de archivos.
- **Alcance de la auditoría**: Inspecciona **únicamente campos de texto del registro**, no la maquetación física del documento (fuentes, márgenes, ubicación del sello) ni normas de puntuación. Los resultados son listas factuales de discrepancias para revisores humanos, nunca dictámenes de cumplimiento.
- **Valores locales predeterminados**: El límite de 60 caracteres en `GW-005` es un valor local predeterminado y no un requisito de GB/T 9704-2012; `GW-007` excluye intencionadamente el carácter `某` de su lista predeterminada para evitar falsos positivos en títulos redactados.

## Compatibilidad

- **Host y entorno de ejecución**: DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0`, Node.js `>=24.9.0 <25` y `pnpm@11.7.0`.
- **Matriz e historial**: Consulta [docs/compatibility.md](docs/compatibility.md) y [CHANGELOG.md](CHANGELOG.md).

## Extensiones y uso avanzado

- **Conjuntos de reglas personalizados**: Copia `rules/gongwen-word-check.yaml` y apunta `rulesFile` a tu archivo YAML personalizado para adaptar reglas o vocabularios sin tocar TypeScript.
- **Deduplicación entre archivos y CI**: Pasa varios registros mediante `files` para detectar números duplicados (`GW-006`) entre lotes o exporta SARIF para flujos de revisión automatizados.

## Preguntas frecuentes

**¿Por qué una fecha en caracteres chinos como 「二〇二六年三月十五日」 genera una advertencia?**
`GW-002` sigue la cláusula 7.3.5.4 de GB/T 9704-2012 y analiza fechas en números arábigos (como `2026-03-15` o `2026年3月15日`). Las fechas en caracteres chinos se notifican como no analizables para que los revisores las normalicen o desactiven la regla con `disabledRules`.

**¿`GW-003` se aprueba en silencio si `docKinds` se deja vacío?**
No. Cuando `docKinds` está vacío, `GW-003` se registra explícitamente en `skipped` con un motivo claro para que una lista `issues` vacía nunca se confunda con una aprobación completa.

**¿Puedo pasar archivos de Excel o Word directamente?**
La herramienta lee JSON, YAML, CSV y TSV directamente. Exporta primero las tablas de Excel/Word a CSV/TSV o pide al asistente que las convierta en el chat antes de invocar la herramienta.

## Ecosistema e interoperabilidad

Forma parte de la familia de complementos DeepSeek Harness de [PerryLink](https://github.com/PerryLink) y se combina de forma natural con `dsh-gongwen-flow-check` para comprobaciones del flujo de despacho. Explora los 99 complementos y su estado en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` ejecuta verificación de tipos, pruebas Vitest, validación de sintaxis del cliente (`check:client`), controles de citas (`check:citations`), sincronización de README, verificación autocontenida y control de deriva del archivo lock. Licencia [Apache-2.0](LICENSE).

<!-- automd:footer -->
