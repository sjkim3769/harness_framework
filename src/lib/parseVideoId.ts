const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/

const CHANNEL_PATH_PREFIXES = ['/channel/', '/@', '/c/']

export function parseVideoId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // URL 파싱을 위해 프로토콜이 없으면 추가
  let urlString = trimmed
  if (!/^https?:\/\//i.test(urlString)) {
    // 프로토콜이 없으면 추가 시도
    urlString = 'https://' + urlString
  }

  let url: URL
  try {
    // 대문자 도메인 처리: URL 생성자가 hostname을 자동으로 소문자 변환
    url = new URL(urlString)
  } catch {
    return null
  }

  const hostname = url.hostname.toLowerCase()
  const pathname = url.pathname

  // youtube.com 또는 youtu.be 도메인만 허용
  const isYoutubeDomain =
    hostname === 'youtube.com' ||
    hostname === 'www.youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'youtu.be'

  if (!isYoutubeDomain) return null

  // 채널 URL 거부
  for (const prefix of CHANNEL_PATH_PREFIXES) {
    if (pathname.startsWith(prefix)) return null
  }

  let videoId: string | null = null

  if (hostname === 'youtu.be') {
    // 단축 URL: youtu.be/XXXX
    const segments = pathname.split('/').filter(Boolean)
    videoId = segments[0] ?? null
  } else {
    // youtube.com 계열
    if (pathname.startsWith('/shorts/')) {
      // Shorts: /shorts/XXXX
      const segments = pathname.split('/').filter(Boolean)
      videoId = segments[1] ?? null
    } else if (pathname.startsWith('/embed/')) {
      // Embed: /embed/XXXX
      const segments = pathname.split('/').filter(Boolean)
      videoId = segments[1] ?? null
    } else {
      // 표준 watch URL 및 모바일: ?v=XXXX
      const v = url.searchParams.get('v')
      // 재생목록 URL: list= 있고 v= 없으면 거부
      if (!v && url.searchParams.has('list')) return null
      videoId = v
    }
  }

  if (!videoId) return null
  if (!VIDEO_ID_PATTERN.test(videoId)) return null

  return videoId
}
