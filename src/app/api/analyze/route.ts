import { NextRequest, NextResponse } from 'next/server'
import type { AnalyzeRequest, AnalyzeResponse, ApiError } from '@/types'

interface OpenAIMessage {
  role: string
  content: string | null
}

interface OpenAIChoice {
  message: OpenAIMessage
  finish_reason?: string
}

interface OpenAIResponse {
  choices: OpenAIChoice[]
}

interface OpenAIErrorResponse {
  error?: {
    code?: string
    message?: string
  }
}

const SYSTEM_PROMPT =
  '당신은 유튜브 댓글 분석 전문가입니다. 주어진 댓글 목록을 분석해 아래 형식으로 정확히 응답하세요:\n\n## 감성 비율\n긍정: X% / 부정: Y% / 중립: Z%\n(합계 100%)\n\n## 잘하고 있는 점\n1. ...\n2. ...\n3. ...\n\n## 개선해야 할 점\n1. ...\n2. ...\n3. ...'

export async function POST(request: NextRequest): Promise<NextResponse<AnalyzeResponse | ApiError>> {
  let body: AnalyzeRequest | null = null
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: '요청 body가 올바르지 않습니다' },
      { status: 400 }
    )
  }

  if (!body || !Array.isArray(body.comments)) {
    return NextResponse.json(
      { error: 'comments 필드가 필요합니다' },
      { status: 400 }
    )
  }

  if (body.comments.length === 0) {
    return NextResponse.json(
      { error: '분석할 댓글이 없습니다' },
      { status: 400 }
    )
  }

  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'OPENAI_API_KEY가 .env.local에 설정되지 않았습니다' },
      { status: 500 }
    )
  }

  // 댓글 전처리: 순서 중요
  // 1. 빈 문자열 + 공백만 있는 댓글 제거
  // 2. 줄바꿈 → 공백 치환
  // 3. 200자 truncate
  const processedComments = body.comments
    .filter((c) => c.trim().length > 0)
    .map((c) => c.replace(/[\n\r]/g, ' ').slice(0, 200))

  const userContent =
    '다음 댓글들을 분석해주세요:\n\n' +
    processedComments.map((c, i) => `${i + 1}. ${c}`).join('\n')

  let response: Response
  try {
    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userContent },
        ],
      }),
    })
  } catch {
    return NextResponse.json(
      { error: 'OpenAI API 연결에 실패했습니다', code: 'NETWORK_ERROR' },
      { status: 502 }
    )
  }

  if (!response.ok) {
    const status = response.status

    let errorCode: string | undefined
    try {
      const errBody: OpenAIErrorResponse = await response.json()
      errorCode = errBody?.error?.code ?? undefined
    } catch {
      // JSON 파싱 실패 시 무시
    }

    if (status === 401) {
      return NextResponse.json(
        { error: 'OpenAI API 키가 유효하지 않습니다', code: 'KEY_INVALID' },
        { status: 401 }
      )
    }
    if (status === 402) {
      return NextResponse.json(
        { error: 'OpenAI API 잔액이 부족합니다', code: 'INSUFFICIENT_QUOTA' },
        { status: 402 }
      )
    }
    if (status === 429) {
      return NextResponse.json(
        { error: 'OpenAI API 요청 한도를 초과했습니다. 잠시 후 다시 시도하세요', code: 'RATE_LIMITED' },
        { status: 429 }
      )
    }
    if (status === 400 && errorCode === 'context_length_exceeded') {
      return NextResponse.json(
        { error: '댓글 데이터가 너무 큽니다. 잠시 후 다시 시도하세요', code: 'TOKEN_LIMIT' },
        { status: 400 }
      )
    }
    if (status === 400) {
      return NextResponse.json(
        { error: '댓글 데이터가 너무 큽니다. 잠시 후 다시 시도하세요', code: 'TOKEN_LIMIT' },
        { status: 400 }
      )
    }
    if (status >= 500) {
      return NextResponse.json(
        { error: 'OpenAI 서버 오류가 발생했습니다', code: 'OPENAI_ERROR' },
        { status: 502 }
      )
    }

    return NextResponse.json(
      { error: 'OpenAI API 오류가 발생했습니다', code: 'OPENAI_ERROR' },
      { status: 502 }
    )
  }

  const data: OpenAIResponse = await response.json()

  if (!data.choices || data.choices.length === 0) {
    return NextResponse.json(
      { error: 'GPT 응답이 비어 있습니다' },
      { status: 500 }
    )
  }

  const content = data.choices[0].message.content
  if (content === null) {
    return NextResponse.json(
      { error: 'GPT 응답 내용이 없습니다' },
      { status: 500 }
    )
  }

  return NextResponse.json({ result: content })
}
