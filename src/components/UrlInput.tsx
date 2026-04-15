"use client"

import { useState } from "react"
import { parseVideoId } from "@/lib/parseVideoId"
import styles from "./UrlInput.module.css"

interface UrlInputProps {
  url: string
  onChange: (url: string) => void
  onSubmit: () => void
  disabled: boolean
  urlError: string | null
  inputRef?: React.RefObject<HTMLInputElement | null>
}

export default function UrlInput({
  url,
  onChange,
  onSubmit,
  disabled,
  urlError,
  inputRef,
}: UrlInputProps) {
  const [localError, setLocalError] = useState<string | null>(null)

  const displayError = urlError ?? localError

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setLocalError(null)
    onChange(e.target.value)
  }

  function handleBlur() {
    if (!url.trim()) return
    const videoId = parseVideoId(url)
    if (videoId === null) {
      setLocalError("올바른 YouTube URL을 입력해 주세요.")
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      onSubmit()
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.inputRow}>
        <input
          ref={inputRef}
          type="text"
          className={`${styles.input} ${displayError ? styles.inputError : ""}`}
          value={url}
          onChange={handleChange}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="YouTube URL을 입력하세요 (예: https://www.youtube.com/watch?v=...)"
          aria-invalid={displayError !== null}
          aria-describedby={displayError ? "url-error" : undefined}
        />
        <button
          className={styles.button}
          onClick={onSubmit}
          disabled={disabled}
        >
          분석 시작
        </button>
      </div>
      {displayError && (
        <p id="url-error" role="alert" className={styles.errorMessage}>
          {displayError}
        </p>
      )}
    </div>
  )
}
