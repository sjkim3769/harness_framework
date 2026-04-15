# Step 1: 타입 정의 + 유틸 함수

## 읽어야 할 파일

- `CLAUDE.md`
- `docs/ARCHITECTURE.md` — TypeScript 타입, URL 파싱 명세, 엣지 케이스 처리 명세 섹션

## 작업

아래 3개 파일을 생성한다.

### 1. `src/types/index.ts`

ARCHITECTURE.md의 "TypeScript 타입" 섹션을 그대로 구현한다:

```typescript
export type Status =
  | 'idle'
  | 'fetching-comments'
  | 'analyzing'
  | 'done'
  | 'empty'
  | 'error'

export interface CommentsResponse {
  comments: string[]
  totalFetched: number
  capped: boolean
}

export interface AnalyzeRequest {
  comments: string[]
}

export interface AnalyzeResponse {
  result: string
}

export interface ApiError {
  error: string
  code?: string
}
```

### 2. `src/lib/parseVideoId.ts`

ARCHITECTURE.md의 "URL 파싱" 섹션을 그대로 구현한다.

지원 형식:
- `youtube.com/watch?v=XXXX` (표준)
- `youtu.be/XXXX` (단축)
- `youtube.com/shorts/XXXX` (Shorts)
- `youtube.com/embed/XXXX` (Embed)
- `m.youtube.com/watch?v=XXXX` (모바일)

거부 조건:
- pathname이 `/channel/`, `/@`, `/c/` 로 시작하는 채널 URL
- `list=` 파라미터가 있고 `v=` 파라미터가 없는 재생목록 URL
- videoId가 `/^[a-zA-Z0-9_-]{11}$/` 패턴에 맞지 않음

엣지 케이스 처리 (ARCHITECTURE.md "YouTube URL 파싱 엣지 케이스" 표 참고):
- URL 앞뒤 공백 → `trim()` 처리
- `t=`, `si=`, `feature=` 등 추가 파라미터 → 무시하고 videoId만 추출
- `http://` → 정상 파싱 허용
- 대문자 도메인 → 소문자 변환 후 파싱

반환 타입: `string | null` (파싱 실패 시 null)

### 3. `src/lib/decodeHtmlEntities.ts`

YouTube API `textDisplay` 필드의 HTML 엔티티를 디코딩하는 유틸.

최소 처리 대상: `&amp;`, `&lt;`, `&gt;`, `&quot;`, `&#39;`, `&#x27;`, `&apos;`

브라우저 DOM을 사용하지 않는 방식으로 구현한다 (서버 사이드 API Route에서 호출되므로).

## Acceptance Criteria

```bash
"/c/Program Files/nodejs/npm.cmd" run build
"/c/Program Files/nodejs/npm.cmd" run lint
```

빌드와 lint가 에러 없이 통과해야 한다.

## 검증 절차

1. 위 AC 커맨드를 순서대로 실행한다.
2. 코드 체크리스트:
   - `parseVideoId`가 11자리 패턴 검증을 수행하는가?
   - 채널 URL을 거부하는가?
   - HTML 엔티티 디코딩이 서버 사이드에서 동작하는가?
   - TypeScript strict mode에서 타입 오류가 없는가?
3. 결과에 따라 `phases/youtube-comment-analyzer/index.json`의 step 1을 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "types/index.ts, lib/parseVideoId.ts, lib/decodeHtmlEntities.ts 생성 완료"`
   - 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 외부 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- `parseVideoId`에서 DOM API (`document.createElement` 등)를 사용하지 마라. 이유: 서버 사이드에서 실행됨.
- `decodeHtmlEntities`에서 `eval()`을 사용하지 마라. 이유: XSS 위험.
- 타입에 `any`를 사용하지 마라. 이유: CLAUDE.md strict mode 위반.
