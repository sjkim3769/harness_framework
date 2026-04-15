# Step 2: API Routes

## 읽어야 할 파일

- `CLAUDE.md`
- `docs/ARCHITECTURE.md` — "API Route 명세" 섹션 (에러 매핑 표 포함)
- `src/types/index.ts`
- `src/lib/decodeHtmlEntities.ts`

## 작업

아래 2개 파일을 생성한다.

### 1. `src/app/api/comments/route.ts`

ARCHITECTURE.md의 `GET /api/comments` 명세를 그대로 구현한다.

**요청 처리:**
- `videoId` 쿼리 파라미터 없음 → 400 반환
- `YOUTUBE_API_KEY` 환경변수 없음 → 500 반환 (`"YOUTUBE_API_KEY가 .env.local에 설정되지 않았습니다"`)

**YouTube API 호출 파라미터:**
```
part=snippet
videoId={videoId}
maxResults=100
order=relevance
key={YOUTUBE_API_KEY}
```

**응답 처리:**
- `items[].snippet.topLevelComment.snippet.textDisplay` 추출
- `decodeHtmlEntities()` 적용
- `items.length === 0` → `{ comments: [], totalFetched: 0, capped: false }` 반환 (에러 아님)
- `pageInfo.totalResults > 100` → `capped: true`

**에러 매핑 (ARCHITECTURE.md 표 참조):**
- YouTube 403 + `reason: keyInvalid` → 403 + code `KEY_INVALID`
- YouTube 403 + `reason: quotaExceeded` → 403 + code `QUOTA_EXCEEDED`
- YouTube 403 + `reason: accessNotConfigured` → 403 + code `API_NOT_ENABLED`
- YouTube 403 + `reason: forbidden` → 403 + code `VIDEO_FORBIDDEN`
- YouTube 404 → 404 + code `VIDEO_NOT_FOUND`
- YouTube 5xx → 502 + code `YOUTUBE_ERROR`
- fetch 실패 (네트워크/타임아웃) → 502 + code `NETWORK_ERROR`

### 2. `src/app/api/analyze/route.ts`

ARCHITECTURE.md의 `POST /api/analyze` 명세를 그대로 구현한다.

**요청 처리:**
- body 없거나 `comments` 필드 없음 → 400 반환
- `comments`가 빈 배열 → 400 반환
- `OPENAI_API_KEY` 환경변수 없음 → 500 반환 (`"OPENAI_API_KEY가 .env.local에 설정되지 않았습니다"`)

**댓글 전처리 (순서 지켜야 함):**
1. 빈 문자열 + 공백만 있는 댓글 제거 (`trim()` 후 length === 0)
2. 각 댓글 줄바꿈(`\n`, `\r`) → 공백 치환
3. 각 댓글 200자로 truncate (`slice(0, 200)`)

**시스템 프롬프트 (ARCHITECTURE.md 그대로):**
```
당신은 유튜브 댓글 분석 전문가입니다. 주어진 댓글 목록을 분석해 아래 형식으로 정확히 응답하세요:

## 감성 비율
긍정: X% / 부정: Y% / 중립: Z%
(합계 100%)

## 잘하고 있는 점
1. ...
2. ...
3. ...

## 개선해야 할 점
1. ...
2. ...
3. ...
```

**OpenAI 호출 파라미터:**
- model: `gpt-4o-mini`
- temperature: `0`

**OpenAI 응답 처리:**
- `choices` 빈 배열 → 500 + `"GPT 응답이 비어 있습니다"`
- `choices[0].message.content` null → 500 + `"GPT 응답 내용이 없습니다"`
- 정상: `{ result: choices[0].message.content }` 반환

**에러 매핑 (ARCHITECTURE.md 표 참조):**
- OpenAI 401 → 401 + code `KEY_INVALID`
- OpenAI 402 → 402 + code `INSUFFICIENT_QUOTA`
- OpenAI 429 → 429 + code `RATE_LIMITED`
- OpenAI 400 (token limit) → 400 + code `TOKEN_LIMIT`
- OpenAI 5xx → 502 + code `OPENAI_ERROR`
- fetch 실패 → 502 + code `NETWORK_ERROR`

## Acceptance Criteria

```bash
"/c/Program Files/nodejs/npm.cmd" run build
"/c/Program Files/nodejs/npm.cmd" run lint
```

빌드와 lint가 에러 없이 통과해야 한다.

## 검증 절차

1. 위 AC 커맨드를 순서대로 실행한다.
2. 코드 체크리스트:
   - API Route 파일에 `"use client"` 지시어가 없는가?
   - `NEXT_PUBLIC_` 환경변수를 참조하지 않는가?
   - 환경변수 누락 시 즉시 500을 반환하는가?
   - `try/catch` + `NextResponse.json()`으로 에러를 처리하는가?
   - 전처리 순서가 명세와 일치하는가?
3. 결과에 따라 `phases/youtube-comment-analyzer/index.json`의 step 2를 업데이트한다:
   - 성공 → `"status": "completed"`, `"summary": "comments route, analyze route 구현 완료"`
   - 실패 → `"status": "error"`, `"error_message": "구체적 에러 내용"`
   - 외부 개입 필요 → `"status": "blocked"`, `"blocked_reason": "구체적 사유"` 후 즉시 중단

## 금지사항

- API Route 파일에 `"use client"`를 추가하지 마라. 이유: API Route는 서버 사이드 전용.
- `NEXT_PUBLIC_` 환경변수를 사용하지 마라. 이유: API 키가 브라우저에 노출됨.
- OpenAI 공식 SDK(`openai` 패키지)를 설치하지 마라. 이유: fetch 직접 호출로 구현 (외부 의존성 최소화, ADR 참고).
- YouTube 에러 응답을 단순 500으로 뭉개지 마라. 이유: 프론트엔드가 에러 코드로 구체적 메시지를 표시해야 함.
