# Step 4: 메인 페이지 + 스타일링

## 읽어야 할 파일

- `CLAUDE.md`
- `docs/ARCHITECTURE.md` — `page.tsx` 상태 관리, 분석 흐름 섹션
- `docs/UI_GUIDE.md` — 색상 팔레트, 타이포그래피, 간격, 레이아웃 규칙
- `src/types/index.ts`
- `src/components/UrlInput.tsx`
- `src/components/StatusMessage.tsx`
- `src/components/AnalysisResult.tsx`

## 작업

### 1. `src/app/page.tsx` (Client Component)

ARCHITECTURE.md의 `page.tsx` 섹션을 그대로 구현한다.

**상태:**
```typescript
const [url, setUrl] = useState<string>('')
const [status, setStatus] = useState<Status>('idle')
const [result, setResult] = useState<string | null>(null)
const [error, setError] = useState<string | null>(null)
const [urlError, setUrlError] = useState<string | null>(null)
const [commentCount, setCommentCount] = useState<number>(0)
const [capped, setCapped] = useState<boolean>(false)
const [analyzedUrl, setAnalyzedUrl] = useState<string | null>(null)
```

**`handleAnalyze()` 흐름 (ARCHITECTURE.md 데이터 흐름 다이어그램 참조):**
1. `parseVideoId(url)` → null이면 urlError 세팅 후 return
2. `setAnalyzedUrl(url)` — 분석 시작 시점에 현재 URL 저장
3. `setStatus('fetching-comments')`
4. `GET /api/comments?videoId={videoId}` 호출
5. 에러 응답 → `setStatus('error')`, `setError(data.error)`, return
6. `comments.length === 0` → `setStatus('empty')`, return
7. `setStatus('analyzing')`
8. `POST /api/analyze` `{ comments }` 호출
9. 에러 응답 → `setStatus('error')`, `setError(data.error)`, return
10. 성공 → `setStatus('done')`, result/commentCount/capped 저장

**에러 발생 시 url 상태는 clear하지 않는다** (사용자가 수정 가능해야 함).

**`handleReset()` 흐름:**
- 모든 상태를 초기값으로 리셋
- UrlInput의 input 필드로 포커스 이동 (useRef 사용)

**렌더링 구조:**
```tsx
<main>
  <h1>YouTube 댓글 분석기</h1>
  <UrlInput ... />
  <StatusMessage status={status} error={error} />
  {status === 'done' && result && analyzedUrl && (
    <AnalysisResult
      result={result}
      commentCount={commentCount}
      capped={capped}
      analyzedUrl={analyzedUrl}
      onReset={handleReset}
    />
  )}
</main>
```

### 2. `src/app/layout.tsx`

루트 레이아웃 (Server Component). boilerplate 유지하되 불필요한 스타일 제거.

### 3. `src/app/globals.css`

UI_GUIDE.md의 색상 팔레트와 타이포그래피를 CSS 변수로 선언한다.

최소 포함 변수:
```css
:root {
  /* 색상 */
  --color-primary: #2563eb;        /* 버튼, 강조 */
  --color-primary-hover: #1d4ed8;
  --color-error: #dc2626;          /* 에러 텍스트 */
  --color-success: #16a34a;        /* 복사 성공 */
  --color-text: #111827;           /* 본문 텍스트 */
  --color-text-secondary: #6b7280; /* 보조 텍스트 */
  --color-border: #d1d5db;
  --color-bg: #ffffff;
  --color-bg-secondary: #f9fafb;

  /* 타이포그래피 */
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  --font-mono: 'Courier New', Courier, monospace;

  /* 간격 */
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
}
```

전역 스타일 (최소):
- `box-sizing: border-box`
- body 폰트, 배경색, 텍스트색
- `main` 최대 너비 600px, 중앙 정렬, 패딩

## Acceptance Criteria

```bash
"/c/Program Files/nodejs/npm.cmd" run build
"/c/Program Files/nodejs/npm.cmd" run lint
```

빌드와 lint가 에러 없이 통과해야 한다.

## 검증 절차

1. 위 AC 커맨드를 순서대로 실행한다.
2. 코드 체크리스트:
   - `page.tsx` 상단에 `"use client"` 지시어가 있는가?
   - `handleAnalyze`에서 에러 발생 시 url을 초기화하지 않는가?
   - `analyzedUrl`이 분석 시작 시점에 저장되는가?
   - `handleReset` 후 포커스가 input으로 이동하는가?
   - CSS 변수에 매직 넘버가 없는가?
   - `globals.css`에 `NEXT_PUBLIC_` 관련 항목이 없는가?
3. 결과에 따라 `phases/youtube-comment-analyzer/index.json`의 step 4를 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "page.tsx, layout.tsx, globals.css 구현 완료. 빌드 통과."`
   - 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 외부 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `page.tsx`에 API 호출 로직(fetch)을 직접 작성하지 마라 (handleAnalyze 내부에서만). 이유: 관심사 분리.
- CSS 파일에 매직 넘버(예: `#2563eb` 직접 사용)를 쓰지 마라. CSS 변수 참조로 대체.
- `globals.css`에서 Tailwind 클래스를 사용하지 마라. 이유: ADR에서 Tailwind 미사용 결정.
- `dangerouslySetInnerHTML`을 사용하지 마라.
