# Harness Framework

Claude Code를 활용해 프로젝트를 **phase → step** 단위로 자동 실행하는 개발 하네스.
각 step을 독립 Claude 세션으로 실행하고, 실패 시 자가 교정(최대 3회 재시도)하며, 완료된 step의 산출물을 다음 step에 컨텍스트로 전달한다.

---

## 전제 조건

| 항목 | 요구사항 |
|------|----------|
| Python | `C:\Users\capri\AppData\Local\Programs\Python\Python38-32\python.exe` (3.8+) |
| Claude Code | `claude` CLI 설치 및 로그인 완료 |
| Git | 저장소 초기화 완료 (`git init`) |
| Node.js | `/c/Program Files/nodejs/node.exe` (v24, Next.js 앱 실행 시 필요) |

---

## 빠른 시작

### 1단계 — 환경변수 설정
```bash
# .env.local 파일 생성 (커밋 금지)
cp .env.example .env.local
# 편집기로 열어 실제 API 키 입력
```

### 2단계 — Phase 파일 작성
`phases/` 폴더 구조와 파일 형식은 `phases/README.md` 참고.
예시는 `phases/_example/` 참고.

### 3단계 — 실행
```bash
# Windows (이 환경)
"/c/Users/capri/AppData/Local/Programs/Python/Python38-32/python.exe" scripts/execute.py {task-name}

# 완료 후 브랜치 자동 push
"/c/Users/capri/AppData/Local/Programs/Python/Python38-32/python.exe" scripts/execute.py {task-name} --push
```

---

## 실행 흐름

```
execute.py 시작
    ↓
feat-{task-name} 브랜치 생성/checkout
    ↓
CLAUDE.md + docs/*.md 로드 (guardrail)
    ↓
pending 상태인 첫 번째 step 실행
    ├── Claude가 작업 수행 + index.json 업데이트
    ├── completed → commit + 다음 step
    ├── error → 최대 3회 재시도 → 실패 시 중단
    └── blocked → 즉시 중단 (사용자 개입 필요)
    ↓
모든 step 완료 → phase 완료 커밋
```

---

## 에러 복구

### `error` 상태 복구
```bash
# phases/{task}/index.json 수동 편집:
# "status": "error" → "pending"
# "error_message" 키 삭제
# 이후 재실행
```

### `blocked` 상태 복구
```bash
# 1. blocked_reason에 적힌 사유 직접 해결 (API 키 설정, 수동 설정 등)
# 2. phases/{task}/index.json 수동 편집:
#    "status": "blocked" → "pending"
#    "blocked_reason" 키 삭제
# 3. 재실행
```

---

## 프로젝트 문서

| 파일 | 내용 |
|------|------|
| `docs/PRD.md` | 제품 요구사항 |
| `docs/ARCHITECTURE.md` | 아키텍처 명세 |
| `docs/ADR.md` | 기술 결정 기록 |
| `docs/UI_GUIDE.md` | UI 디자인 가이드 |
| `phases/README.md` | Phase 파일 작성법 |
| `.claude/commands/harness.md` | Harness 워크플로우 전체 가이드 |
