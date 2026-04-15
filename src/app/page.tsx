"use client"

import { useRef, useState } from "react"
import type { Status } from "@/types"
import { parseVideoId } from "@/lib/parseVideoId"
import UrlInput from "@/components/UrlInput"
import StatusMessage from "@/components/StatusMessage"
import AnalysisResult from "@/components/AnalysisResult"

export default function Home() {
  const [url, setUrl] = useState<string>("")
  const [status, setStatus] = useState<Status>("idle")
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [urlError, setUrlError] = useState<string | null>(null)
  const [commentCount, setCommentCount] = useState<number>(0)
  const [capped, setCapped] = useState<boolean>(false)
  const [analyzedUrl, setAnalyzedUrl] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)

  const isLoading =
    status === "fetching-comments" || status === "analyzing"

  async function handleAnalyze() {
    const videoId = parseVideoId(url)
    if (videoId === null) {
      setUrlError("올바른 YouTube URL을 입력해 주세요.")
      return
    }

    setUrlError(null)
    setAnalyzedUrl(url)
    setStatus("fetching-comments")
    setError(null)

    try {
      const commentsRes = await fetch(
        `/api/comments?videoId=${encodeURIComponent(videoId)}`
      )
      const commentsData = await commentsRes.json()

      if (!commentsRes.ok) {
        setStatus("error")
        setError(commentsData.error ?? "댓글을 불러오는 중 오류가 발생했습니다.")
        return
      }

      const {
        comments,
        totalFetched,
        capped: isCapped,
      } = commentsData as {
        comments: string[]
        totalFetched: number
        capped: boolean
      }

      if (comments.length === 0) {
        setStatus("empty")
        return
      }

      setStatus("analyzing")

      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comments }),
      })
      const analyzeData = await analyzeRes.json()

      if (!analyzeRes.ok) {
        setStatus("error")
        setError(analyzeData.error ?? "분석 중 오류가 발생했습니다.")
        return
      }

      setStatus("done")
      setResult(analyzeData.result)
      setCommentCount(totalFetched)
      setCapped(isCapped)
    } catch {
      setStatus("error")
      setError("네트워크 오류가 발생했습니다. 인터넷 연결을 확인해 주세요.")
    }
  }

  function handleReset() {
    setUrl("")
    setStatus("idle")
    setResult(null)
    setError(null)
    setUrlError(null)
    setAnalyzedUrl(null)
    setCommentCount(0)
    setCapped(false)
    inputRef.current?.focus()
  }

  return (
    <main className="page-main">
      <h1 className="page-title">YouTube 댓글 분석기</h1>
      <UrlInput
        inputRef={inputRef}
        url={url}
        onChange={(newUrl) => {
          setUrl(newUrl)
          setUrlError(null)
        }}
        onSubmit={handleAnalyze}
        disabled={isLoading}
        urlError={urlError}
      />
      <StatusMessage status={status} error={error} />
      {status === "done" && result && analyzedUrl && (
        <AnalysisResult
          result={result}
          commentCount={commentCount}
          capped={capped}
          analyzedUrl={analyzedUrl}
          onReset={handleReset}
        />
      )}
    </main>
  )
}
