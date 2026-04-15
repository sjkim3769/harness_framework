"use client"

import { useState } from "react"
import styles from "./AnalysisResult.module.css"

interface AnalysisResultProps {
  result: string
  commentCount: number
  capped: boolean
  analyzedUrl: string
  onReset: () => void
}

export default function AnalysisResult({
  result,
  commentCount,
  capped,
  analyzedUrl,
  onReset,
}: AnalysisResultProps) {
  const [copied, setCopied] = useState(false)
  const [clipboardError, setClipboardError] = useState<string | null>(null)

  async function handleCopy() {
    if (copied) return

    const text = [
      "[YouTube 댓글 분석 결과]",
      `영상: ${analyzedUrl}`,
      `댓글 수: ${commentCount}개${capped ? " (상위 100개 분석)" : ""}`,
      "",
      result,
    ].join("\n")

    if (!navigator.clipboard) {
      setClipboardError("클립보드 복사를 지원하지 않는 환경입니다")
      return
    }

    try {
      await navigator.clipboard.writeText(text)
      setClipboardError(null)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setClipboardError("클립보드 복사를 지원하지 않는 환경입니다")
    }
  }

  const headerText = capped
    ? `총 ${commentCount}개 댓글 분석 (100개 초과 — 상위 100개 분석)`
    : `총 ${commentCount}개 댓글 분석`

  return (
    <div className={styles.container}>
      <p className={styles.source}>분석한 영상: {analyzedUrl}</p>
      <p className={styles.header}>{headerText}</p>
      <pre className={styles.result}>{result}</pre>
      <div className={styles.actions}>
        <button
          className={`${styles.buttonCopy} ${copied ? styles.buttonCopied : ""}`}
          onClick={handleCopy}
          disabled={copied}
        >
          {copied ? "복사됨 ✓" : "결과 복사"}
        </button>
        <button className={styles.buttonReset} onClick={onReset}>
          새 영상 분석
        </button>
      </div>
      {clipboardError && (
        <p className={styles.clipboardError}>{clipboardError}</p>
      )}
    </div>
  )
}
