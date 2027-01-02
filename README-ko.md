# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · 오프라인 읽기 전용 로컬 플러그인

## 개요

`dsh-gongwen-word-check`는 문서 담당자, 기안자 및 사무국 검토자를 위한 DeepSeek Harness(DSH) 오프라인 읽기 전용 공문 대장 점검 플러그인입니다. 하나 이상의 공문 대장(JSON, YAML, CSV, TSV)을 읽어 기본 규칙 파일 `rules/gongwen-word-check.yaml`(`GW-001`–`GW-007`)에 따라 문서번호 육각괄호 형식, 시행일자 파싱, 기관별 문서 종류 목록, 수신처, 제목 길이 상한, 중복 문서번호, 템플릿 자리표시자 잔존 여부를 행·열 단위로 찾아냅니다.

![dsh-gongwen-word-check 도구 카드](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## 빠른 시작

1. 플러그인을 설치합니다.

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. 프로파일 패치에 활성화합니다(별도 `config`가 없으면 `rules/gongwen-word-check.yaml`을 자동 사용).

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. 등록을 확인하고 기본 샘플을 실행합니다(소스 설치 시 `pnpm run build` 선행).

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

기본 샘플 `samples/quickstart/input/GW-001-unsafe.json`의 예상 결과는 `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` 및 `skipped: 1`입니다. 제거는 `dsh plugin --profile <name> remove dsh-gongwen-word-check`를 사용하세요. Excel/WPS 파일은 **CSV UTF-8**로 내보낸 뒤 입력하세요.

## 핵심 기능

- **데이터 기반 7개 대장 규칙**: 문서번호 형식(`GW-001`), 시행일자(`GW-002`), 기관별 문서 종류(`GW-003`), 수신처(`GW-004`), 제목 길이 상한(`GW-005`), 단일 및 다중 파일 중복 번호(`GW-006`), 자리표시자 잔존(`GW-007`)을 검사합니다.
- **다중 형식 읽기 전용 파싱**: `file`, `files`, 인라인 `material`로 JSON/YAML/CSV/TSV를 읽으며 원본 파일을 수정하지 않습니다.
- **명시적 건너뜀 및 인용 가드**: `GW-003`의 `docKinds`는 기본 비어 있어 미설정 시 `skipped`에 기록되며, 로드 시 인용과 심각도 상한(`warn`/`info`)을 검증합니다.
- **Web UI 도구 카드 및 스킬 지원**: `./client`로 Web UI 도구 카드를 제공하며, 지원 프로파일에서 `gongwen-word-check` 스킬과 `/gongwen` 명령을 등록합니다.

## 동작 방식

메모리에서 결정론적으로 규칙을 대조해 구조화된 `issues`, `skipped`, `clean`, `execution`, `warnings`를 반환하며 Markdown 보고서나 SARIF로 내보낼 수 있습니다.

![dsh-gongwen-word-check 흐름도](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## 명령어, 도구 및 UI

- **도구**: `gongwen_word_check`(`file`, `files`, `material` 지원; 세부 규칙은 [docs/configuration.md](docs/configuration.md) 참고).
- **스킬 및 명령어**: `gongwen-word-check` 스킬과 `/gongwen` 명령을 제공합니다.
- **UI**: `./client`를 통해 Web UI 전용 도구 카드를 등록합니다. 상세 설명은 [docs/DETAIL.md](docs/DETAIL.md)를 참고하세요.

## 구성

주요 구성 키는 `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms`, `maxMaterialBytes`입니다. 전체 스키마와 규칙 목록은 [docs/configuration.md](docs/configuration.md)에서 확인할 수 있습니다.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## 보안 경계, 권한 및 알려진 제한사항

- **권한**: 순수 로컬 읽기 전용 ESM 플러그인(`network: false`, `writes: []`)으로 외부 통신이나 파일 수정을 수행하지 않습니다.
- **검사 범위**: 공문 대장의 텍스트 항목만 검사하며, 실제 문서 판형(글꼴, 여백, 직인 위치)이나 문장부호 규정은 검사하지 않습니다. 결과는 검토자 참고용 차이 목록입니다.
- **로컬 기본값**: `GW-005`의 60자 상한은 GB/T 9704-2012 규정치가 아닌 로컬 기본값이며, `GW-007`은 비공개 사유 제목 오탐을 막기 위해 `某`를 기본 단어 목록에서 제외합니다.

## 호환성

- **호스트 및 런타임**: DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1`, `pnpm@11.28.5`.
- **세부 내역**: [docs/compatibility.md](docs/compatibility.md) 및 [CHANGELOG.md](CHANGELOG.md) 참고.

## 확장 및 고급 사용법

- **사용자 지정 규칙 파일**: `rules/gongwen-word-check.yaml`을 복사하고 `rulesFile` 경로를 지정해 코드 수정 없이 규칙과 용어를 바꿀 수 있습니다.
- **다중 파일 중복 검사 및 CI**: `files`로 여러 대장을 함께 전달해 `GW-006` 중복 번호를 찾거나 SARIF 출력으로 CI에 통합할 수 있습니다.

## FAQ

**한자 날짜(예: 「二〇二六年三月十五日」)에서 경고가 뜨는 이유는 무엇인가요?**
`GW-002`는 GB/T 9704-2012 7.3.5.4에 따라 아라비아 숫자 날짜(`2026-03-15` 등)를 파싱합니다. 필요 시 형식을 통일하거나 `disabledRules`로 해당 규칙을 비활성화하세요.

**`docKinds`를 비워 두면 `GW-003`이 조용히 통과되나요?**
아니요. 미설정 시 사유와 함께 `skipped` 목록에 명시적으로 표시됩니다.

**Excel이나 Word 파일을 바로 넣을 수 있나요?**
JSON, YAML, CSV, TSV를 직접 읽습니다. Excel/Word는 UTF-8 CSV/TSV로 내보낸 뒤 전달하세요.

## 생태계 및 상호운용성

PerryLink가 관리하는 DeepSeek Harness 플러그인 제품군에 속하며 `dsh-gongwen-flow-check`와 함께 사용할 수 있습니다. 전체 목록은 [docs/family.md](docs/family.md)를 참고하세요.

## 개발 및 라이선스

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check`는 타입 검사, 단위 테스트, `check:client`, `check:citations`, README 동기화, 자체 포함성 및 잠금 파일 검사를 수행합니다. [Apache-2.0](LICENSE) 라이선스를 따릅니다.
