# 프로젝트: YouTube Comment Analyzer

## 기술 스택
- 프레임워크: Next.js 15 (App Router)
- 언어: TypeScript (strict mode)
- 스타일링: CSS Modules + globals.css (Tailwind 없음)
- 외부 API: YouTube Data API v3, OpenAI Chat Completions API (gpt-4o-mini)
- 패키지 매니저: npm

## 파일 구조
```
src/
├── app/
│   ├── page.tsx              # 메인 페이지 (Client Component)
│   ├── layout.tsx            # 루트 레이아웃 (Server Component)
│   ├── globals.css           # CSS 변수 + 전역 스타일
│   └── api/
│       ├── comments/route.ts # YouTube API 호출 (서버 사이드)
│       └── analyze/route.ts  # OpenAI API 호출 (서버 사이드)
├── components/
│   ├── UrlInput.tsx
│   ├── StatusMessage.tsx
│   └── AnalysisResult.tsx
└── types/
    └── index.ts              # Status, CommentsResponse, AnalyzeResponse 타입
.env.local                    # API 키 (커밋 금지)
.env.example                  # 키 이름만 (커밋 가능)
next.config.ts
```

## 환경변수
`.env.local` 설정 예시:
```
YOUTUBE_API_KEY=AIzaSy...
OPENAI_API_KEY=sk-...
```
> `.env.example`에 키 이름만 남기고 커밋. `.env.local`은 절대 커밋 금지.

## 아키텍처 규칙
- CRITICAL: API 키를 클라이언트 컴포넌트에서 직접 사용하지 말 것. 반드시 `app/api/` Route를 통해서만 외부 API 호출.
- CRITICAL: 환경변수에 `NEXT_PUBLIC_` 접두사 사용 금지. `YOUTUBE_API_KEY`, `OPENAI_API_KEY`는 서버 사이드 전용.
- CRITICAL: `.env.local`을 절대 git에 커밋하지 말 것.
- `"use client"`는 상태/이벤트가 필요한 컴포넌트에만. API Route 파일에는 사용 금지.
- 외부 UI 라이브러리(shadcn, MUI 등) 추가 금지. 직접 작성한 CSS만 사용.
- CSS 변수는 `globals.css`의 `:root`에 선언하고 매직 넘버 사용 금지.
- `docs/UI_GUIDE.md`의 Anti-pattern 목록 준수.

## 댓글 처리 규칙
- 댓글 수집: `maxResults=100`으로 YouTube API 호출 (최대 100개)
- 댓글 0개: `status = 'empty'` 처리. `/api/analyze` 호출하지 않음. UI에 "분석할 내용 없음" 표시.
- 댓글 100개 초과: YouTube API가 자동으로 상위 100개만 반환. `capped: true` 플래그로 UI에 "상위 100개 분석" 표시.
- GPT 전달 전: 댓글 개당 최대 200자로 truncate (토큰 초과 방지)

## API Route 규칙
- comments route: `GET /api/comments?videoId={id}`
  - 반환: `{ comments: string[], totalFetched: number, capped: boolean }`
- analyze route: `POST /api/analyze` — body: `{ comments: string[] }`
  - 반환: `{ result: string }`
- 두 route 모두 `try/catch` + `NextResponse.json()`으로 에러 응답 반환
- OpenAI 호출 시 `temperature: 0` 설정
- YouTube 403 에러: `error.errors[0].reason`으로 `keyInvalid` / `quotaExceeded` 구분

## GPT 프롬프트 규칙
- 시스템 프롬프트에 출력 형식 명시 (긍정/부정/중립 비율 + 강점 목록 + 개선점 목록)
- 댓글은 최대 100개, 개당 최대 200자로 잘라서 토큰 초과 방지
- GPT 응답 파싱은 정규식 없이, 반환된 텍스트를 그대로 표시

## 명령어
```bash
"/c/Program Files/nodejs/npm.cmd" install   # 의존성 설치
"/c/Program Files/nodejs/npm.cmd" run dev   # 개발 서버 (localhost:3000)
"/c/Program Files/nodejs/npm.cmd" run build # 프로덕션 빌드 (검증용)
"/c/Program Files/nodejs/npm.cmd" run lint  # ESLint
```

## ⚠️ Gotchas
- npm은 PATH 미등록 — 전체 경로 `/c/Program Files/nodejs/npm.cmd` 사용 필수
- YouTube API `commentThreads`는 댓글 비활성화 영상에서 빈 배열 반환 (에러 아님, `status = 'empty'` 처리)
- YouTube API 403은 두 가지: `keyInvalid`(잘못된 키) / `quotaExceeded`(할당량 초과) — `reason` 필드로 구분
- OpenAI 응답 텍스트는 `response.choices[0].message.content`에 있음
- videoId 파싱: `youtube.com/watch?v=XXXX`와 `youtu.be/XXXX` 두 형식 모두 처리해야 함
- Next.js App Router에서 API Route는 `app/api/.../route.ts` 형식 (`pages/api/` 아님)
- API Route 응답 타임아웃 기본 30초. GPT 분석이 길어질 경우 504 에러 발생 가능

## 개발 프로세스
- 새 기능은 Plan 모드에서 설계 후 구현
- 커밋 메시지는 conventional commits 형식 (feat:, fix:, docs:, refactor:)
