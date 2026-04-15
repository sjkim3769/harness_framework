# 아키텍처: YouTube Comment Analyzer

## 디렉토리 구조
```
src/
├── app/
│   ├── page.tsx                  # 메인 페이지 (Client Component)
│   ├── layout.tsx                # 루트 레이아웃 (Server Component)
│   ├── globals.css               # CSS 변수 + 전역 스타일
│   └── api/
│       ├── comments/
│       │   └── route.ts          # YouTube Data API 호출
│       └── analyze/
│           └── route.ts          # OpenAI API 호출
├── components/
│   ├── UrlInput.tsx              # URL 입력 폼 + 클라이언트 사이드 URL 검증
│   ├── StatusMessage.tsx         # 로딩 / 에러 / 빈댓글 상태 표시
│   └── AnalysisResult.tsx        # 분석 결과 텍스트 + 복사 버튼
├── lib/
│   ├── parseVideoId.ts           # YouTube URL → videoId 파싱 유틸
│   └── decodeHtmlEntities.ts     # HTML 엔티티 디코딩 유틸
└── types/
    └── index.ts                  # 공유 TypeScript 타입
.env.local                        # API 키 (gitignore, 커밋 금지)
.env.example                      # 키 이름 목록 (커밋 가능, 값 없음)
next.config.ts                    # Next.js 설정
```

---

## 환경변수

### `.env.example` (커밋 가능)
```
YOUTUBE_API_KEY=
OPENAI_API_KEY=
```

### `.env.local` (커밋 금지, 실제 키 입력)
```
YOUTUBE_API_KEY=AIzaSy...
OPENAI_API_KEY=sk-...
```

### 서버 시작 시 검증
API Route 최초 호출 시 환경변수 존재 여부를 확인한다.
누락된 경우 HTTP 500 + 명확한 메시지 반환:
```
"YOUTUBE_API_KEY가 .env.local에 설정되지 않았습니다"
"OPENAI_API_KEY가 .env.local에 설정되지 않았습니다"
```

---

## TypeScript 타입 (`src/types/index.ts`)

```typescript
// UI 상태 머신
export type Status =
  | 'idle'               // 초기 상태
  | 'fetching-comments'  // YouTube API 호출 중
  | 'analyzing'          // OpenAI API 호출 중
  | 'done'               // 분석 완료
  | 'empty'              // 댓글 0개 또는 비활성화
  | 'error'              // 에러 발생

// /api/comments 응답
export interface CommentsResponse {
  comments: string[]     // 전처리 완료된 댓글 텍스트 배열
  totalFetched: number   // 실제 수집된 댓글 수 (최대 100)
  capped: boolean        // YouTube가 100개로 자른 경우 true
}

// /api/analyze 요청 body
export interface AnalyzeRequest {
  comments: string[]
}

// /api/analyze 응답
export interface AnalyzeResponse {
  result: string         // GPT가 생성한 분석 텍스트 (그대로 표시)
}

// API Route 에러 응답 공통 형식
export interface ApiError {
  error: string          // 사용자에게 표시할 메시지
  code?: string          // 디버깅용 에러 코드 (예: 'QUOTA_EXCEEDED')
}
```

---

## URL 파싱 (`src/lib/parseVideoId.ts`)

지원하는 YouTube URL 형식과 파싱 규칙:

| 형식 | 예시 | 파싱 방법 |
|------|------|-----------|
| 표준 watch URL | `youtube.com/watch?v=XXXX` | `URLSearchParams.get('v')` |
| 단축 URL | `youtu.be/XXXX` | pathname의 첫 번째 세그먼트 |
| Shorts | `youtube.com/shorts/XXXX` | `/shorts/` 이후 세그먼트 |
| Embed | `youtube.com/embed/XXXX` | `/embed/` 이후 세그먼트 |
| 모바일 | `m.youtube.com/watch?v=XXXX` | 표준 watch URL과 동일 |

videoId 유효성 조건: 영문/숫자/하이픈/언더스코어로 구성된 11자리 문자열 (`/^[a-zA-Z0-9_-]{11}$/`)

거부 조건 (에러 반환):
- 채널 URL: pathname이 `/channel/`, `/@`, `/c/` 로 시작
- 재생목록 URL: `list=` 파라미터가 있고 `v=` 파라미터가 없음
- 파싱 후 videoId가 11자리 패턴에 맞지 않음

---

## 컴포넌트 역할

### `page.tsx` (Client Component)
상태 관리 및 API 호출 오케스트레이터.

```typescript
// 상태
const [url, setUrl] = useState<string>('')
const [status, setStatus] = useState<Status>('idle')
const [result, setResult] = useState<string | null>(null)
const [error, setError] = useState<string | null>(null)
const [commentCount, setCommentCount] = useState<number>(0)
const [capped, setCapped] = useState<boolean>(false)
const [analyzedUrl, setAnalyzedUrl] = useState<string | null>(null)  // 결과 출처 표시용

// 분석 흐름
async function handleAnalyze() {
  // 1. URL 검증 (parseVideoId) → 실패 시 urlError 상태 세팅 후 return
  // 2. setAnalyzedUrl(url)  ← 분석 시작 시점에 현재 URL 저장
  // 3. status = 'fetching-comments'
  // 4. GET /api/comments?videoId={id}
  // 5. comments.length === 0 → status = 'empty', return
  // 6. status = 'analyzing'
  // 7. POST /api/analyze { comments }
  // 8. status = 'done', result 저장
  // 에러 발생 시: status = 'error', error 메시지 저장. url 상태는 clear하지 않음
}

function handleReset() {
  setUrl('')
  setStatus('idle')
  setResult(null)
  setError(null)
  setAnalyzedUrl(null)
  setCommentCount(0)
  setCapped(false)
  // UrlInput의 입력 필드로 포커스 이동 (ref 사용)
}
```

### `UrlInput.tsx`
- URL 입력 필드 + "분석 시작" 버튼
- Enter 키 제출 지원 (`onKeyDown: e.key === 'Enter' → handleAnalyze()`)
- 분석 진행 중(`fetching-comments` / `analyzing`) 입력 필드 및 버튼 모두 `disabled`
- **onBlur URL 검증**: 포커스 이탈 시 `parseVideoId` 호출
  - 입력값이 빈 문자열이면 검증 건너뜀 (사용자가 아직 입력 전)
  - 유효하지 않으면 `urlError` 상태에 에러 메시지 저장 → 필드 하단에 표시
  - onChange 시 `urlError` 즉시 초기화 (타이핑 시작하면 에러 사라짐)
- 버튼 `disabled` 조건: `status === 'fetching-comments' || status === 'analyzing'`

### `StatusMessage.tsx`
status 값에 따른 메시지 렌더링:

| Status | 표시 내용 |
|--------|-----------|
| `fetching-comments` | "1/2  댓글 수집 중..." |
| `analyzing` | "2/2  AI 분석 중...  (최대 30초 소요)" |
| `empty` | "분석할 내용 없음 (댓글이 없거나 비활성화된 영상입니다)" |
| `error` | 에러 메시지 (error 상태값) |
| `done` / `idle` | 렌더링 안 함 |

### `AnalysisResult.tsx`
- `status === 'done'`일 때만 렌더링
- **영상 출처**: `분석한 영상: {analyzedUrl}` (상단, monospace, 작은 폰트)
- 헤더: `총 {commentCount}개 댓글 분석` + capped=true면 `(100개 초과 — 상위 100개 분석)`
- result 텍스트를 `<pre>` 또는 줄바꿈 보존하여 렌더링 (innerHTML 사용 금지 → XSS 방지)
- "결과 복사" 버튼: `navigator.clipboard.writeText()` 호출
  - 복사 내용: 영상 URL + 댓글 수 + 감성 비율 + 잘하고 있는 점 + 개선점 (PRD F-05 형식)
  - 성공: 버튼 텍스트 "복사됨 ✓" (green-500) 2초 후 "결과 복사"로 원복. 2초 중 재클릭 방지
  - 실패 / 미지원: "클립보드 복사를 지원하지 않는 환경입니다" 표시
- "새 영상 분석" 버튼: 클릭 시 `handleReset()` 호출

---

## API Route 명세

### `GET /api/comments?videoId={id}`

**요청 검증:**
- `videoId` 쿼리 파라미터 없음 → 400 Bad Request
- `YOUTUBE_API_KEY` 환경변수 없음 → 500

**YouTube API 호출:**
```
GET https://www.googleapis.com/youtube/v3/commentThreads
  ?part=snippet
  &videoId={videoId}
  &maxResults=100
  &order=relevance
  &key={YOUTUBE_API_KEY}
```

**응답 데이터 추출:**
- 댓글 텍스트 경로: `items[].snippet.topLevelComment.snippet.textDisplay`
- `textDisplay`: HTML 엔티티 포함 가능 → `decodeHtmlEntities()`로 디코딩
- `pageInfo.totalResults`: 전체 댓글 수 (100 초과 여부 판단)

**정상 응답 (200):**
```json
{
  "comments": ["댓글1", "댓글2", "..."],
  "totalFetched": 87,
  "capped": false
}
```

**에러 응답 매핑:**

| YouTube API 에러 | HTTP | `error.errors[0].reason` | 반환 코드 | 메시지 |
|-----------------|------|--------------------------|-----------|--------|
| 잘못된 API 키 | 403 | `keyInvalid` | `KEY_INVALID` | "YouTube API 키가 유효하지 않습니다" |
| 할당량 초과 | 403 | `quotaExceeded` | `QUOTA_EXCEEDED` | "YouTube API 일일 할당량을 초과했습니다" |
| API 미활성화 | 403 | `accessNotConfigured` | `API_NOT_ENABLED` | "YouTube Data API v3가 활성화되지 않았습니다" |
| 비공개/제한 영상 | 403 | `forbidden` | `VIDEO_FORBIDDEN` | "비공개 영상은 분석할 수 없습니다" |
| 영상 없음 | 404 | — | `VIDEO_NOT_FOUND` | "영상을 찾을 수 없습니다" |
| YouTube 서버 오류 | 5xx | — | `YOUTUBE_ERROR` | "YouTube 서버 오류가 발생했습니다" |
| 네트워크/타임아웃 | — | fetch 실패 | `NETWORK_ERROR` | "YouTube API 연결에 실패했습니다" |

> 연령 제한 영상: YouTube API는 `commentThreads` 호출 시 403 + `reason: forbidden` 반환.
> `VIDEO_FORBIDDEN`으로 통합 처리.

---

### `POST /api/analyze`

**요청 body:**
```json
{ "comments": ["댓글1", "댓글2", "..."] }
```

**요청 검증:**
- body가 없거나 `comments` 필드 없음 → 400 Bad Request
- `comments`가 빈 배열 → 400 Bad Request (page.tsx에서 사전 차단되어야 함)
- `OPENAI_API_KEY` 환경변수 없음 → 500

**댓글 전처리:**
```
1. 빈 문자열 댓글 제거 (filter)
2. 각 댓글을 200자로 truncate (slice(0, 200))
3. 댓글 내 줄바꿈(\n, \r)을 공백으로 치환
```

**OpenAI API 호출:**
```
POST https://api.openai.com/v1/chat/completions
Authorization: Bearer {OPENAI_API_KEY}
Content-Type: application/json

{
  "model": "gpt-4o-mini",
  "temperature": 0,
  "messages": [
    {
      "role": "system",
      "content": "당신은 유튜브 댓글 분석 전문가입니다. 주어진 댓글 목록을 분석해 아래 형식으로 정확히 응답하세요:\n\n## 감성 비율\n긍정: X% / 부정: Y% / 중립: Z%\n(합계 100%)\n\n## 잘하고 있는 점\n1. ...\n2. ...\n3. ...\n\n## 개선해야 할 점\n1. ...\n2. ...\n3. ..."
    },
    {
      "role": "user",
      "content": "다음 댓글들을 분석해주세요:\n\n{댓글 목록}"
    }
  ]
}
```

**정상 응답 (200):**
```json
{ "result": "## 감성 비율\n긍정: 68% / 부정: 12% / 중립: 20%\n..." }
```

**에러 응답 매핑:**

| OpenAI 에러 | HTTP | 반환 코드 | 메시지 |
|------------|------|-----------|--------|
| 잘못된 API 키 | 401 | `KEY_INVALID` | "OpenAI API 키가 유효하지 않습니다" |
| 잔액 부족 | 402 | `INSUFFICIENT_QUOTA` | "OpenAI API 잔액이 부족합니다" |
| 요청 한도 초과 | 429 | `RATE_LIMITED` | "OpenAI API 요청 한도를 초과했습니다. 잠시 후 다시 시도하세요" |
| 토큰 초과 | 400 | `TOKEN_LIMIT` | "댓글 데이터가 너무 큽니다. 잠시 후 다시 시도하세요" |
| OpenAI 서버 오류 | 5xx | `OPENAI_ERROR` | "OpenAI 서버 오류가 발생했습니다" |
| 응답 타임아웃 | 504 | `TIMEOUT` | "분석 시간이 초과됐습니다. 다시 시도하세요" |
| 네트워크 실패 | — | `NETWORK_ERROR` | "OpenAI API 연결에 실패했습니다" |

---

## 데이터 흐름 (전체)

```
[사용자]
  YouTube URL 입력 + "분석 시작" 클릭
         │
         ▼
[UrlInput.tsx + lib/parseVideoId.ts]
  클라이언트 사이드 URL 검증
  ├─ 실패 → 에러 메시지 즉시 표시 (API 호출 없음)
  └─ 성공 → videoId 추출
         │
         ▼
[page.tsx]
  status = 'fetching-comments'
  버튼 disabled
  GET /api/comments?videoId={id}
         │
         ▼
[api/comments/route.ts]  ← 서버 사이드
  환경변수 검증 (YOUTUBE_API_KEY)
  YouTube Data API v3 호출
  응답 파싱 (textDisplay 추출 + HTML 엔티티 디코딩)
  ├─ 에러 → ApiError 반환
  └─ 성공 → CommentsResponse 반환
         │
         ▼
[page.tsx]
  ├─ 에러 → status = 'error', 에러 메시지 저장
  ├─ comments.length === 0 → status = 'empty' (종료)
  └─ comments.length > 0
         │
         ▼
[page.tsx]
  status = 'analyzing'
  POST /api/analyze  body: { comments }
         │
         ▼
[api/analyze/route.ts]  ← 서버 사이드
  환경변수 검증 (OPENAI_API_KEY)
  댓글 전처리 (200자 truncate, 줄바꿈 제거, 빈 항목 제거)
  OpenAI Chat Completions 호출 (temperature: 0)
  ├─ 에러 → ApiError 반환
  └─ 성공 → AnalyzeResponse 반환
         │
         ▼
[page.tsx]
  ├─ 에러 → status = 'error'
  └─ 성공 → status = 'done', result / commentCount / capped 저장
         │
         ▼
[AnalysisResult.tsx]
  댓글 수 헤더 렌더링 (capped 여부 포함)
  result 텍스트 렌더링 (textContent, XSS 방지)
  "결과 복사" 버튼
```

---

## 엣지 케이스 처리 명세

### YouTube URL 파싱 엣지 케이스

| 입력 | 처리 |
|------|------|
| `https://www.youtube.com/watch?v=abc123&t=30s` | `t` 파라미터 무시, videoId만 추출 |
| `https://www.youtube.com/watch?v=abc123&list=PLxxx` | `list` 파라미터 무시, videoId 추출 |
| `https://youtu.be/abc123?si=trackingParam` | `si` 파라미터 무시, videoId 추출 |
| `https://www.youtube.com/shorts/abc123?feature=share` | 쿼리 파라미터 무시, videoId 추출 |
| URL 앞뒤 공백 | `trim()` 처리 후 파싱 |
| `http://` (비HTTPS) | 정상 파싱 허용 |
| 대문자 도메인 (`YOUTUBE.COM`) | 소문자 변환 후 파싱 |

### 댓글 데이터 엣지 케이스

| 케이스 | 처리 |
|--------|------|
| 이모지만 있는 댓글 (예: "👍👍👍") | 그대로 전달 (GPT 처리 가능) |
| URL만 있는 댓글 | 그대로 전달 |
| HTML 엔티티 포함 (`&amp;`, `&lt;`, `&#39;`) | `decodeHtmlEntities()`로 디코딩 후 전달 |
| 줄바꿈 포함 댓글 | 공백으로 치환 후 전달 |
| 200자 초과 댓글 | 200자로 truncate 후 전달 |
| 빈 문자열 댓글 | 전처리 시 제거 |
| 공백만 있는 댓글 | `trim()` 후 빈 문자열 → 제거 |
| 전처리 후 모든 댓글이 제거된 경우 | `comments.length === 0` → `status = 'empty'` |

### OpenAI 응답 엣지 케이스

| 케이스 | 처리 |
|--------|------|
| `choices` 배열이 비어 있음 | 500 + `"GPT 응답이 비어 있습니다"` |
| `choices[0].message.content`가 null | 500 + `"GPT 응답 내용이 없습니다"` |
| GPT가 형식을 지키지 않은 응답 반환 | 파싱 없이 그대로 표시 (허용) |
| `finish_reason: 'length'` (응답 잘림) | 잘린 텍스트 그대로 표시 + 별도 처리 없음 |

### 클립보드 복사 엣지 케이스

| 케이스 | 처리 |
|--------|------|
| `navigator.clipboard` 미지원 | 버튼 disabled + 안내 메시지 |
| `clipboard.writeText()` 거부 (권한) | 에러 catch → 안내 메시지 |
| 복사 성공 | 버튼 텍스트 "복사됨!" → 2초 후 원복 |

---

## 보안

| 항목 | 처리 방법 |
|------|-----------|
| API 키 브라우저 노출 | `NEXT_PUBLIC_` 접두사 사용 금지. 서버 사이드 전용 |
| XSS | GPT 결과를 `innerHTML`로 렌더링 금지. `textContent` 사용 |
| `.env.local` 유출 | `.gitignore`에 추가. CI/CD 환경에서도 시크릿으로 관리 |
| API Route 남용 | 로컬 전용이므로 Rate limiting 미구현 (ADR-002 참조) |

---

## API 키 보안

- 키는 `.env.local`에만 존재 (서버 프로세스 메모리)
- `NEXT_PUBLIC_` 접두사 사용 금지 (브라우저 번들 포함 방지)
- `.env.local`은 `.gitignore`에 포함
- `.env.example`에는 키 이름만 커밋 (값 없음)
- 브라우저 DevTools Network 탭 — Request Header / Response Body 어디에도 키 미노출
