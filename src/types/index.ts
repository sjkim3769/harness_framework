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
