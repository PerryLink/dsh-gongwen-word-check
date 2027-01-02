# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local somente leitura e offline

## Visão geral

`dsh-gongwen-word-check` é um plugin local, offline e somente leitura para DeepSeek Harness (DSH) voltado a secretarias, redatores e revisores de documentos oficiais. Ele lê um ou mais registros documentais (JSON, YAML, CSV ou TSV) e aplica o conjunto de regras `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) linha a linha para apontar discrepâncias em número do documento, data de emissão, tipo documental, destinatário principal, tamanho do título, duplicidades e marcadores de modelo remanescentes.

![Cartão de ferramenta dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Ative no patch de perfil (usa `rules/gongwen-word-check.yaml` por padrão):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Verifique o registro e execute o exemplo incluído (rode `pnpm run build` antes ao usar a partir do código-fonte):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

A amostra `samples/quickstart/input/GW-001-unsafe.json` retorna `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` e `skipped: 1`. Para remover: `dsh plugin --profile <name> remove dsh-gongwen-word-check`. Ao exportar do Excel ou WPS, salve como **CSV UTF-8**.

## Principais recursos

- **Auditoria de 7 regras orientada a dados**: Verifica colchetes hexagonais no número (`GW-001`), datas analisáveis (`GW-002`), lista institucional de tipos (`GW-003`), destinatário principal (`GW-004`), limite de tamanho do título (`GW-005`), duplicidade intra e entre arquivos (`GW-006`) e marcadores de modelo (`GW-007`).
- **Leitura multiformato sem alteração**: Aceita JSON, YAML, CSV e TSV via `file`, `files` ou `material` sem modificar os originais.
- **Pulos explícitos e guarda de citações**: `GW-003` vem com `docKinds` vazio e é registrado em `skipped` até ser configurado; o carregamento valida citações e teto de severidade (`warn` / `info`).
- **Cartão Web e skill**: Inclui cartão dedicado de Web UI (`./client`), a skill `gongwen-word-check` e o comando `/gongwen`.

## Como funciona

Executa correspondência determinística em memória e devolve `issues`, `skipped`, `clean`, `execution` e `warnings` estruturados, com opção de relatório Markdown ou exportação SARIF.

![Fluxograma dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Comandos, ferramentas e interface

- **Ferramenta**: `gongwen_word_check` (`file`, `files`, `material`; detalhes em [docs/configuration.md](docs/configuration.md)).
- **Skill e comando**: Registra `gongwen-word-check` e `/gongwen` em perfis compatíveis.
- **UI**: Cartão Web via `./client`; notas adicionais em [docs/DETAIL.md](docs/DETAIL.md).

## Configuração

As principais chaves são `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` e `maxMaterialBytes`. Veja o esquema completo em [docs/configuration.md](docs/configuration.md).

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Plugin ESM local somente leitura (`network: false`, `writes: []`), sem rede nem escrita em disco.
- **Escopo**: Verifica apenas campos textuais do registro, não o layout físico do documento (fontes, margens, carimbos) nem pontuação; o resultado apoia a revisão humana.
- **Padrões locais**: O limite de 60 caracteres de `GW-005` é um padrão local e não da norma GB/T 9704-2012; `GW-007` exclui `某` propositalmente para evitar falsos positivos em títulos sigilosos.

## Compatibilidade

- **Host e runtime**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` e `pnpm@11.28.5`.
- **Matriz**: Veja [docs/compatibility.md](docs/compatibility.md) e [CHANGELOG.md](CHANGELOG.md).

## Extensões e uso avançado

- **Regras customizadas**: Copie `rules/gongwen-word-check.yaml` e aponte `rulesFile` para o arquivo customizado.
- **Duplicidade entre arquivos e CI**: Passe vários registros em `files` para `GW-006` ou exporte SARIF para CI.

## FAQ

**Por que uma data em numerais chineses gera alerta?**
`GW-002` segue GB/T 9704-2012 7.3.5.4 e analisa datas em algarismos arábicos (`2026-03-15`, etc.); normalize o formato ou desative via `disabledRules`.

**`GW-003` passa silenciosamente se `docKinds` estiver vazio?**
Não. Ele aparece explicitamente em `skipped` com o motivo informado.

**Aceita Excel ou Word diretamente?**
Lê diretamente JSON, YAML, CSV e TSV; exporte Excel/Word para CSV/TSV UTF-8 primeiro.

## Ecossistema e interoperabilidade

Parte da família de plugins DeepSeek Harness da PerryLink, combinando-se com `dsh-gongwen-flow-check`. Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` executa checagem de tipos, testes unitários, `check:client`, `check:citations`, sincronia de README, verificação autocontida e lockfile. Licenciado sob [Apache-2.0](LICENSE).
