# phases/ 디렉토리

이 폴더는 Harness 프레임워크의 실행 단위인 **phase**들을 담는다.
`execute.py`가 이 폴더를 기준으로 동작한다.

---

## 디렉토리 구조

```
phases/
├── index.json              # 전체 phase 현황 (top-level 인덱스)
├── _example/               # 예시 — 구조 참고용 (실행 가능)
│   ├── index.json
│   └── step0.md
└── {task-name}/            # 실제 작업 디렉토리 (예: 0-mvp, 1-polish)
    ├── index.json          # 이 phase의 step 목록 및 상태
    ├── step0.md            # Step 0 명세
    ├── step1.md            # Step 1 명세
    └── step{N}-output.json # execute.py가 생성 (gitignore 대상)
```

---

## 파일 설명

### `phases/index.json` (top-level)

모든 phase의 현황을 관리한다. execute.py가 phase 완료/실패 시 자동으로 업데이트한다.

```json
{
  "phases": [
    { "dir": "0-mvp", "status": "pending" }
  ]
}
```

- `dir`: phase 디렉토리명
- `status`: `pending` | `completed` | `error` | `blocked`
- 타임스탬프(`completed_at`, `failed_at`, `blocked_at`)는 execute.py가 자동 기록

### `phases/{task-name}/index.json`

해당 phase 내 step 목록과 상태를 관리한다.

```json
{
  "project": "YouTube Comment Analyzer",
  "phase": "0-mvp",
  "steps": [
    { "step": 0, "name": "project-setup", "status": "pending" },
    { "step": 1, "name": "api-layer",     "status": "pending" },
    { "step": 2, "name": "ui-components", "status": "pending" }
  ]
}
```

Step이 완료되면 Claude가 아래 필드를 추가하고, execute.py가 타임스탬프를 기록한다:

| 전이 | Claude가 기록 | execute.py가 기록 |
|------|--------------|------------------|
| → `completed` | `"summary": "한 줄 요약"` | `"completed_at"`, `"started_at"` |
| → `error` | `"error_message": "에러 내용"` | `"failed_at"` |
| → `blocked` | `"blocked_reason": "차단 사유"` | `"blocked_at"` |

### `phases/{task-name}/step{N}.md`

각 step의 작업 명세. `.claude/commands/harness.md`의 Step 설계 원칙을 따라 작성한다.

---

## 새 Phase 시작하기

1. `phases/index.json` 생성 또는 `phases` 배열에 항목 추가:
   ```json
   { "dir": "0-mvp", "status": "pending" }
   ```

2. `phases/0-mvp/` 폴더 생성 후 `index.json` 작성

3. `phases/0-mvp/step0.md`, `step1.md` ... 작성

4. 실행:
   ```bash
   # Windows (이 환경)
   "/c/Users/capri/AppData/Local/Programs/Python/Python38-32/python.exe" scripts/execute.py 0-mvp

   # macOS / Linux
   python3 scripts/execute.py 0-mvp
   ```

---

## 에러 복구

### error 상태인 step 재실행
`phases/{task-name}/index.json`에서:
```json
{ "step": 1, "name": "api-layer", "status": "error", "error_message": "..." }
```
→ `status`를 `"pending"`으로, `error_message` 키를 삭제 후 execute.py 재실행

### blocked 상태인 step 재실행
`blocked_reason`에 적힌 사유를 해결한 뒤:
→ `status`를 `"pending"`으로, `blocked_reason` 키를 삭제 후 execute.py 재실행
