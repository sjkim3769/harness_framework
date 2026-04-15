import { NextRequest, NextResponse } from 'next/server'
import { decodeHtmlEntities } from '@/lib/decodeHtmlEntities'
import type { CommentsResponse, ApiError } from '@/types'

interface YouTubeErrorItem {
  reason: string
}

interface YouTubeErrorResponse {
  error?: {
    code?: number
    errors?: YouTubeErrorItem[]
  }
}

interface YouTubeCommentSnippet {
  topLevelComment: {
    snippet: {
      textDisplay: string
    }
  }
}

interface YouTubeCommentThread {
  snippet: YouTubeCommentSnippet
}

interface YouTubeCommentListResponse {
  items?: YouTubeCommentThread[]
  pageInfo?: {
    totalResults: number
  }
}

export async function GET(request: NextRequest): Promise<NextResponse<CommentsResponse | ApiError>> {
  const { searchParams } = new URL(request.url)
  const videoId = searchParams.get('videoId')

  if (!videoId) {
    return NextResponse.json(
      { error: 'videoId 파라미터가 필요합니다', code: 'MISSING_PARAM' },
      { status: 400 }
    )
  }

  const apiKey = process.env.YOUTUBE_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'YOUTUBE_API_KEY가 .env.local에 설정되지 않았습니다' },
      { status: 500 }
    )
  }

  const url = new URL('https://www.googleapis.com/youtube/v3/commentThreads')
  url.searchParams.set('part', 'snippet')
  url.searchParams.set('videoId', videoId)
  url.searchParams.set('maxResults', '100')
  url.searchParams.set('order', 'relevance')
  url.searchParams.set('key', apiKey)

  let response: Response
  try {
    response = await fetch(url.toString())
  } catch {
    return NextResponse.json(
      { error: 'YouTube API 연결에 실패했습니다', code: 'NETWORK_ERROR' },
      { status: 502 }
    )
  }

  if (!response.ok) {
    const status = response.status

    if (status === 404) {
      return NextResponse.json(
        { error: '영상을 찾을 수 없습니다', code: 'VIDEO_NOT_FOUND' },
        { status: 404 }
      )
    }

    if (status === 403) {
      let reason = ''
      try {
        const body: YouTubeErrorResponse = await response.json()
        reason = body?.error?.errors?.[0]?.reason ?? ''
      } catch {
        // JSON 파싱 실패 시 reason 빈 문자열 유지
      }

      if (reason === 'keyInvalid') {
        return NextResponse.json(
          { error: 'YouTube API 키가 유효하지 않습니다', code: 'KEY_INVALID' },
          { status: 403 }
        )
      }
      if (reason === 'quotaExceeded') {
        return NextResponse.json(
          { error: 'YouTube API 일일 할당량을 초과했습니다', code: 'QUOTA_EXCEEDED' },
          { status: 403 }
        )
      }
      if (reason === 'accessNotConfigured') {
        return NextResponse.json(
          { error: 'YouTube Data API v3가 활성화되지 않았습니다', code: 'API_NOT_ENABLED' },
          { status: 403 }
        )
      }
      // forbidden (비공개/제한/연령제한)
      return NextResponse.json(
        { error: '비공개 영상은 분석할 수 없습니다', code: 'VIDEO_FORBIDDEN' },
        { status: 403 }
      )
    }

    if (status >= 500) {
      return NextResponse.json(
        { error: 'YouTube 서버 오류가 발생했습니다', code: 'YOUTUBE_ERROR' },
        { status: 502 }
      )
    }

    return NextResponse.json(
      { error: 'YouTube API 오류가 발생했습니다', code: 'YOUTUBE_ERROR' },
      { status: 502 }
    )
  }

  const data: YouTubeCommentListResponse = await response.json()
  const items = data.items ?? []
  const totalResults = data.pageInfo?.totalResults ?? 0

  if (items.length === 0) {
    return NextResponse.json({ comments: [], totalFetched: 0, capped: false })
  }

  const comments = items.map((item) =>
    decodeHtmlEntities(item.snippet.topLevelComment.snippet.textDisplay)
  )

  return NextResponse.json({
    comments,
    totalFetched: comments.length,
    capped: totalResults > 100,
  })
}
