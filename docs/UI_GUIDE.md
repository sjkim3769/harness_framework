# UI 디자인 가이드

## 디자인 원칙
1. **도구처럼 보여야 한다.** 마케팅 페이지가 아니라 매일 쓰는 대시보드. 장식 없이 기능이 전면에 나온다.
2. **정보 계층이 명확해야 한다.** 무엇을 입력하고, 무엇이 진행 중이며, 무엇이 결과인지 한눈에 구분된다.
3. **다크 모드 고정, 무채색 기반.** 색상은 상태 전달(에러/성공)에만 사용. 브랜드 컬러 없음.

---

## AI 슬롭 안티패턴 — 하지 마라

| 금지 사항 | 이유 |
|-----------|------|
| `backdrop-filter: blur()` | glass morphism은 AI 템플릿의 가장 흔한 징후 |
| gradient-text (배경 그라데이션 텍스트) | AI가 만든 SaaS 랜딩의 1번 특징 |
| "Powered by AI" 배지 | 기능이 아니라 장식. 사용자에게 가치 없음 |
| `box-shadow` 글로우 애니메이션 | 네온 글로우 = AI 슬롭 |
| 보라/인디고 브랜드 색상 | "AI = 보라색" 클리셰 |
| 모든 카드에 동일한 `rounded-2xl` | 균일한 둥근 모서리는 템플릿 느낌 |
| 배경 gradient orb (`blur-3xl` 원형) | 모든 AI 랜딩 페이지에 있는 장식 |
| 헤더에 "✨", "🚀" 이모지 | 진지한 도구에 어울리지 않음 |

---

## 색상

### 배경
| 용도 | 값 |
|------|------|
| 페이지 배경 | `#0a0a0a` |
| 카드 / 컨테이너 | `#141414` |
| 입력 필드 배경 | `#1a1a1a` |
| 구분선 / 테두리 | `#262626` (neutral-800) |

### 텍스트
| 용도 | 값 |
|------|------|
| 주 텍스트 (제목) | `#ffffff` |
| 본문 | `#d4d4d4` (neutral-300) |
| 보조 (라벨, 설명) | `#a3a3a3` (neutral-400) |
| 비활성 / 플레이스홀더 | `#737373` (neutral-500) |

### 시맨틱 색상 (상태 전달 전용)
| 용도 | 값 |
|------|------|
| 성공 / 긍정 | `#22c55e` (green-500) |
| 에러 / 부정 | `#ef4444` (red-500) |
| 경고 | `#f59e0b` (amber-500) |
| 중립 / 정보 | `#525252` (neutral-600) |
| 로딩 / 진행 중 | `#a3a3a3` (neutral-400) |

> 시맨틱 색상은 상태 아이콘, 에러 메시지 텍스트, 결과 강조에만 사용. 버튼 배경이나 브랜드에 사용 금지.

---

## 컴포넌트

### 카드
```css
border-radius: 8px;                          /* rounded-lg */
background: #141414;
border: 1px solid #262626;                   /* border-neutral-800 */
padding: 24px;                               /* p-6 */
```

### 버튼
```css
/* Primary (주 액션) */
border-radius: 8px;
background: #ffffff;
color: #000000;
padding: 10px 20px;
font-size: 14px;
font-weight: 500;
/* hover */
background: #e5e5e5;   /* neutral-200 */

/* 비활성 (disabled) */
background: #262626;
color: #525252;
cursor: not-allowed;

/* Text (보조 액션) */
color: #737373;
background: transparent;
/* hover */
color: #d4d4d4;
```

### 입력 필드
```css
border-radius: 8px;
background: #1a1a1a;
border: 1px solid #262626;
padding: 12px 16px;                          /* py-3 px-4 */
font-size: 14px;
color: #ffffff;
/* focus */
border-color: #525252;
outline: none;
/* placeholder */
color: #737373;
```

### 상태 메시지
```css
/* 로딩 */
color: #a3a3a3;
font-size: 14px;

/* 에러 */
color: #ef4444;
font-size: 14px;

/* 빈 결과 (댓글 없음) */
color: #737373;
font-size: 14px;

/* 인라인 필드 에러 (URL 검증 실패) */
color: #ef4444;
font-size: 12px;
margin-top: 6px;
```

### 입력 필드 — 유효성 상태
```css
/* 기본 (입력 전 또는 정상) */
border: 1px solid #262626;

/* 에러 (onBlur 검증 실패) */
border: 1px solid #ef4444;

/* 포커스 */
border: 1px solid #525252;
outline: none;
```
- 에러 상태일 때 필드 하단에 에러 메시지 표시 (`font-size: 12px; color: #ef4444;`)
- 사용자가 필드를 다시 수정 시작하면 에러 상태 즉시 해제 (onChange 시 reset)

### 결과 영역
```css
background: #141414;
border: 1px solid #262626;
border-radius: 8px;
padding: 24px;
white-space: pre-wrap;    /* GPT 텍스트 줄바꿈 보존 */
font-size: 14px;
line-height: 1.7;
color: #d4d4d4;
/* 등장 시 fade-in */
animation: fadeIn 0.2s ease;
```

### 복사 버튼 상태 전환
- 기본 텍스트: `"결과 복사"`
- 클릭 직후 (2초간): `"복사됨 ✓"` + 텍스트 색상 `#22c55e` (green-500)
- 2초 후: 텍스트와 색상 원래대로 복귀 (`setTimeout` 2000ms)
- 전환 중 연속 클릭 방지: 복사됨 상태일 때 버튼 비활성화

### 로딩 단계 표시 텍스트
```
단계 1: "1/2  댓글 수집 중..."
단계 2: "2/2  AI 분석 중...  (최대 30초 소요)"
```
- 단계 전환 시 이전 텍스트를 즉시 교체 (fade 없이)
- 모노스페이스 폰트 불필요, 일반 `font-size: 14px; color: #a3a3a3;`

### 영상 출처 표시 (결과 상단)
```css
font-size: 12px;
color: #737373;
font-family: monospace;
word-break: break-all;   /* 긴 URL 강제 줄바꿈 */
margin-bottom: 16px;
```
- 레이블: `"분석한 영상:"` + URL 텍스트 (링크 아님, 단순 텍스트)

---

## 레이아웃

- **최대 너비**: `640px` (단일 컬럼 도구, 넓게 펼칠 필요 없음)
- **정렬**: 페이지 중앙 정렬 (`margin: 0 auto`). 내부 콘텐츠는 좌측 정렬.
- **패딩**: 페이지 좌우 `24px`, 상하 `48px`
- **섹션 간격**: `32px` (`space-y-8`)
- **요소 간격**: `12px` (`gap-3`) ~ `16px` (`gap-4`)
- **그리드 금지**: 단일 컬럼 선형 흐름만. 입력 → 로딩 → 결과 순서.

---

## 타이포그래피

| 용도 | 속성 |
|------|------|
| 페이지 제목 | `font-size: 24px; font-weight: 600; color: #ffffff;` |
| 섹션 제목 | `font-size: 14px; font-weight: 500; color: #a3a3a3; text-transform: uppercase; letter-spacing: 0.05em;` |
| 본문 | `font-size: 14px; font-weight: 400; color: #d4d4d4; line-height: 1.7;` |
| 라벨 | `font-size: 12px; font-weight: 500; color: #a3a3a3;` |
| 코드 / 경로 | `font-family: monospace; font-size: 13px; color: #d4d4d4; background: #1a1a1a; padding: 2px 6px; border-radius: 4px;` |
| 에러 메시지 | `font-size: 13px; color: #ef4444;` |

---

## 애니메이션

허용:
- **opacity fade-in**: `opacity 0.2s ease` — 결과 영역 등장 시
- **로딩 텍스트**: 없음 (execute.py의 `◐◓◑◒` 패턴 참고. UI에선 단순 텍스트로 표시)

금지:
- `transform: scale()` pulse 효과
- 배경/테두리 색상 전환 (`transition: background-color`)
- 무한 반복 애니메이션 (`animation: spin infinite`)
- 슬라이드 인/아웃 전환

---

## 아이콘

- SVG 인라인 삽입. 외부 아이콘 라이브러리(lucide, heroicons CDN 등) 금지.
- `stroke-width: 1.5`
- 크기: `16px` (인라인 텍스트), `20px` (버튼 내부)
- 색상: 부모 요소의 `currentColor` 상속
- 아이콘을 둥근 배경 박스로 감싸지 않는다 (`rounded-full bg-xxx p-2` 패턴 금지)
