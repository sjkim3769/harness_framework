# Step 3: 컴포넌트 구현

## 읽어야 할 파일

- `CLAUDE.md`
- `docs/ARCHITECTURE.md` — "컴포넌트 역할" 섹션
- `docs/UI_GUIDE.md` — 색상, 타이포그래피, 간격, Anti-pattern 목록
- `src/types/index.ts`
- `src/lib/parseVideoId.ts`

## 작업

아래 3개 컴포넌트를 생성한다. 모든 컴포넌트는 `"use client"` 지시어를 포함한다.

### 1. `src/components/UrlInput.tsx`

**Props:**
```typescript
interface UrlInputProps {
  url: string
  onChange: (url: string) => void
  onSubmit: () => void
  disabled: boolean
  urlError: string | null
}
```

**동작:**
- `<input type="text">` + `<button>분석 시작</button>`
- Enter 키 제출: `onKeyDown` 핸들러에서 `e.key === 'Enter'` 감지 → `onSubmit()` 호출
- **onBlur 검증**: 포커스 이탈 시 `parseVideoId(url)` 호출
  - 빈 문자열이면 건너뜀
  - null 반환 시 urlError 세팅 (props via parent)
- **onChange**: 입력 시 urlError 즉시 초기화 + `onChange(value)` 호출
- `urlError`가 있으면 필드 하단에 에러 메시지 표시 (`<p role="alert">`)
- `disabled=true`일 때 input과 button 모두 disabled
- button `disabled` 조건: `disabled` prop이 true일 때

### 2. `src/components/StatusMessage.tsx`

**Props:**
```typescript
interface StatusMessageProps {
  status: Status
  error: string | null
}
```

**Status별 렌더링 (ARCHITECTURE.md 표 참조):**

| Status | 표시 내용 |
|--------|-----------|
| `fetching-comments` | "1/2  댓글 수집 중..." |
| `analyzing` | "2/2  AI 분석 중...  (최대 30초 소요)" |
| `empty` | "분석할 내용 없음 (댓글이 없거나 비활성화된 영상입니다)" |
| `error` | `error` prop 내용 |
| `done` / `idle` | 렌더링 안 함 (null 반환) |

### 3. `src/components/AnalysisResult.tsx`

**Props:**
```typescript
interface AnalysisResultProps {
  result: string
  commentCount: number
  capped: boolean
  analyzedUrl: string
  onReset: () => void
}
```

**렌더링 내용:**
1. **영상 출처**: `분석한 영상: {analyzedUrl}` (상단, monospace 폰트, 작은 크기)
2. **헤더**: `총 {commentCount}개 댓글 분석` + `capped=true`면 ` (100개 초과 — 상위 100개 분석)` 추가
3. **result 텍스트**: `<pre>` 태그로 줄바꿈 보존 렌더링. `innerHTML` 사용 금지 — `textContent` 사용
4. **"결과 복사" 버튼**:
   - 클릭 시 `navigator.clipboard.writeText()` 호출
   - 복사 내용 형식:
     ```
     [YouTube 댓글 분석 결과]
     영상: {analyzedUrl}
     댓글 수: {commentCount}개{capped ? ' (상위 100개 분석)' : ''}

     {result}
     ```
   - 성공: 버튼 텍스트 "복사됨 ✓" (초록색) → 2초 후 "결과 복사" 원복. 2초 중 재클릭 방지 (`disabled`)
   - `navigator.clipboard` 미지원 또는 거부: "클립보드 복사를 지원하지 않는 환경입니다" 표시
5. **"새 영상 분석" 버튼**: 클릭 시 `onReset()` 호출

## Acceptance Criteria

```bash
"/c/Program Files/nodejs/npm.cmd" run build
"/c/Program Files/nodejs/npm.cmd" run lint
```

빌드와 lint가 에러 없이 통과해야 한다.

## 검증 절차

1. 위 AC 커맨드를 순서대로 실행한다.
2. 코드 체크리스트:
   - 3개 컴포넌트 모두 `"use client"` 지시어가 있는가?
   - `AnalysisResult`에서 `innerHTML` 대신 `textContent` 또는 `<pre>` 사용하는가?
   - 복사 버튼이 2초 중 재클릭을 방지하는가?
   - `navigator.clipboard` 미지원 케이스를 처리하는가?
   - `StatusMessage`가 `idle`/`done` 상태에서 null을 반환하는가?
   - `urlError`가 `role="alert"` 접근성 속성을 갖는가?
3. 결과에 따라 `phases/youtube-comment-analyzer/index.json`의 step 3을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "UrlInput, StatusMessage, AnalysisResult 컴포넌트 생성 완료"`
   - 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 외부 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `innerHTML`로 result를 렌더링하지 마라. 이유: XSS 취약점.
- 외부 UI 라이브러리(shadcn, MUI, Radix 등)를 설치하지 마라. 이유: CLAUDE.md 규칙 위반.
- 매직 넘버(색상 hex, px 값 등)를 컴포넌트 내에 직접 작성하지 마라. 이유: CSS 변수로 관리해야 함.
- `dangerouslySetInnerHTML`을 사용하지 마라. 이유: XSS 취약점.
