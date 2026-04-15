# Step 0: Next.js 프로젝트 초기화

## 읽어야 할 파일

먼저 아래 파일들을 읽고 프로젝트의 아키텍처와 설계 의도를 파악하라:

- `CLAUDE.md`
- `docs/ARCHITECTURE.md`
- `docs/ADR.md`

## 작업

`src/` 폴더가 존재하지 않으면 Next.js 프로젝트를 초기화하라.

1. 프로젝트 루트에서 아래 명령어를 실행한다:
   ```bash
   "/c/Program Files/nodejs/npm.cmd" create --yes next-app@latest . \
     --typescript \
     --no-tailwind \
     --eslint \
     --app \
     --src-dir \
     --no-import-alias
   ```
2. 생성된 `src/app/page.tsx`를 열고 boilerplate를 모두 제거한 뒤 아래 내용만 남긴다:
   ```tsx
   export default function Home() {
     return <main />;
   }
   ```
3. `src/app/globals.css`의 기본 스타일을 모두 제거하고 `:root` 블록만 남긴다 (내용 비워도 됨):
   ```css
   :root {
   }
   ```
4. `.env.example` 파일을 루트에 생성한다:
   ```
   YOUTUBE_API_KEY=
   OPENAI_API_KEY=
   ```
5. `.gitignore`에 `.env.local`과 `.env.*.local`이 있는지 확인하고, 없으면 추가한다.
6. `next.config.ts`에 불필요한 설정이 없는지 확인한다 (기본값 유지).

## Acceptance Criteria

```bash
"/c/Program Files/nodejs/npm.cmd" run build
```

빌드가 에러 없이 통과해야 한다.

## 검증 절차

1. 위 AC 커맨드를 실행한다.
2. 아키텍처 체크리스트를 확인한다:
   - `src/app/` 구조가 ARCHITECTURE.md와 일치하는가?
   - `NEXT_PUBLIC_` 접두사 환경변수가 없는가?
   - `.env.local`이 `.gitignore`에 있는가?
   - `src/app/page.tsx`에 JS 로직이 없는가?
3. 결과에 따라 `phases/youtube-comment-analyzer/index.json`의 step 0을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "Next.js 15 초기화 완료, .env.example 생성"`
   - 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 외부 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- Tailwind CSS를 설치하거나 선택하지 마라. 이유: ADR에서 Tailwind 미사용으로 결정됨.
- `src/app/page.tsx`에 JS 로직(useState, useEffect 등)을 인라인으로 작성하지 마라. 이유: CLAUDE.md CRITICAL 규칙 위반.
- `NEXT_PUBLIC_` 접두사 환경변수를 만들지 마라. 이유: API 키가 브라우저에 노출됨.
- 기존 파일을 삭제하지 마라.
