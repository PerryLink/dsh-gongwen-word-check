# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Lokales Offline-Plugin (nur lesend)

## Überblick

`dsh-gongwen-word-check` ist ein lokales, offline arbeitendes Nur-Lese-Plugin für DeepSeek Harness (DSH) für Sekretariate, Verfasser und Prüfer amtlicher Dokumente. Es liest ein oder mehrere Dokumentenregister (JSON, YAML, CSV oder TSV) und prüft jede Zeile anhand von `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) auf Abweichungen bei Aktenzeichenklammern, Ausgabedatum, Dokumenttyp-Liste, Hauptempfänger, Titellänge, Dubletten und verbliebenen Vorlagen-Platzhaltern.

![dsh-gongwen-word-check Tool-Karte](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Im Profil-Patch aktivieren (nutzt standardmäßig `rules/gongwen-word-check.yaml`):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Registrierung prüfen und mitgeliefertes Beispiel ausführen (bei Quellinstallation vorher `pnpm run build` ausführen):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

Das Beispiel `samples/quickstart/input/GW-001-unsafe.json` liefert `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` und `skipped: 1`. Deinstallation: `dsh plugin --profile <name> remove dsh-gongwen-word-check`. Exporte aus Excel oder WPS als **CSV UTF-8** speichern.

## Kernfunktionen

- **Datengesteuerte 7-Regel-Prüfung**: Prüft sechseckige Klammern (`GW-001`), parsebare Daten (`GW-002`), konfigurierte Dokumenttypen (`GW-003`), Hauptempfänger (`GW-004`), Titellängenlimit (`GW-005`), dateiinterne und dateiübergreifende Dubletten (`GW-006`) sowie Platzhalter (`GW-007`).
- **Nur-Lese-Import mehrerer Formate**: Liest JSON, YAML, CSV und TSV über `file`, `files` oder `material`, ohne Quelldateien zu verändern.
- **Explizites Überspringen und Zitatprüfung**: `GW-003` wird mit leerer `docKinds`-Liste ausgeliefert und erscheint bis zur Konfiguration unter `skipped`; beim Laden werden Zitate und Schweregradgrenzen (`warn`/`info`) geprüft.
- **Web-UI-Tool-Karte & Skill**: Liefert eine eigene Web-UI-Karte (`./client`) sowie den Skill `gongwen-word-check` und den Befehl `/gongwen`.

## Funktionsweise

Das Plugin führt deterministische Regelprüfungen im Arbeitsspeicher aus und gibt strukturierte Felder (`issues`, `skipped`, `clean`, `execution`, `warnings`) sowie optional Markdown oder SARIF aus.

![dsh-gongwen-word-check Ablaufdiagramm](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Befehle, Tools & UI

- **Tool**: `gongwen_word_check` (`file`, `files`, `material`; Details in [docs/configuration.md](docs/configuration.md)).
- **Skill & Befehl**: Registriert `gongwen-word-check` und `/gongwen` in unterstützten Profilen.
- **UI**: Web-UI-Tool-Karte über `./client`; ergänzende Hinweise in [docs/DETAIL.md](docs/DETAIL.md).

## Konfiguration

Wichtige Konfigurationsschlüssel sind `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` und `maxMaterialBytes`. Vollständiges Schema in [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Berechtigungen**: Reines lokales Nur-Lese-ESM-Plugin (`network: false`, `writes: []`) ohne Netzwerkzugriff oder Schreibvorgänge.
- **Prüfumfang**: Prüft ausschließlich Textfelder im Register, kein physisches Layout (Schriften, Ränder, Siegel) und keine Zeichensetzung; Ergebnisse dienen nur der menschlichen Prüfung.
- **Lokale Standardwerte**: Das 60-Zeichen-Limit in `GW-005` ist ein lokaler Standard und keine Vorgabe aus GB/T 9704-2012; `GW-007` schließt `某` bewusst aus, um Fehlalarme bei geschwärzten Titeln zu vermeiden.

## Kompatibilität

- **Host & Laufzeit**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` und `pnpm@11.28.5`.
- **Matrix**: Siehe [docs/compatibility.md](docs/compatibility.md) und [CHANGELOG.md](CHANGELOG.md).

## Erweiterungen & fortgeschrittene Nutzung

- **Eigene Regelwerke**: Kopieren Sie `rules/gongwen-word-check.yaml` und verweisen Sie über `rulesFile` auf Ihre Datei.
- **Dateiübergreifende Dubletten & CI**: Übergeben Sie mehrere Register über `files` für `GW-006` oder exportieren Sie SARIF für CI-Pipelines.

## FAQ

**Warum löst ein Datum in chinesischen Zahlzeichen eine Warnung aus?**
`GW-002` folgt GB/T 9704-2012 7.3.5.4 und parst Daten mit arabischen Ziffern (`2026-03-15` usw.). Vereinheitlichen Sie das Format oder deaktivieren Sie die Regel über `disabledRules`.

**Wird `GW-003` stillschweigend bestanden, wenn `docKinds` leer ist?**
Nein. Die Regel wird mit Begründung explizit unter `skipped` aufgeführt.

**Können Excel- oder Word-Dateien direkt gelesen werden?**
Direkt unterstützt werden JSON, YAML, CSV und TSV; exportieren Sie Excel/Word zuerst als UTF-8-CSV/TSV.

## Ökosystem & Interoperabilität

Teil der PerryLink-Plugin-Familie für DeepSeek Harness und gut kombinierbar mit `dsh-gongwen-flow-check`. Gesamtkatalog unter [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` führt Typprüfung, Unit-Tests, `check:client`, `check:citations`, README-Sync, Self-Contained-Prüfung und Lockfile-Check aus. Lizenziert unter [Apache-2.0](LICENSE).
