"use client"

import type { Status } from "@/types"
import styles from "./StatusMessage.module.css"

interface StatusMessageProps {
  status: Status
  error: string | null
}

export default function StatusMessage({ status, error }: StatusMessageProps) {
  if (status === "idle" || status === "done") {
    return null
  }

  if (status === "fetching-comments") {
    return <p className={styles.loading}>1/2&nbsp;&nbsp;댓글 수집 중...</p>
  }

  if (status === "analyzing") {
    return (
      <p className={styles.loading}>
        2/2&nbsp;&nbsp;AI 분석 중...&nbsp;&nbsp;(최대 30초 소요)
      </p>
    )
  }

  if (status === "empty") {
    return (
      <p className={styles.empty}>
        분석할 내용 없음 (댓글이 없거나 비활성화된 영상입니다)
      </p>
    )
  }

  if (status === "error") {
    return <p className={styles.error}>{error}</p>
  }

  return null
}
