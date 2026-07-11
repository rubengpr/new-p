'use client'

import { useState } from 'react'
import { Headphones, Square } from 'lucide-react'

type AudioReportButtonProps = {
  report: string
  playLabel: string
  playingLabel: string
  stopLabel: string
  unsupportedLabel: string
  locale: string
}

export function AudioReportButton({
  report,
  playLabel,
  playingLabel,
  stopLabel,
  unsupportedLabel,
  locale,
}: AudioReportButtonProps) {
  const [isPlaying, setIsPlaying] = useState(false)
  const [unsupported, setUnsupported] = useState(false)

  function toggle() {
    if (!('speechSynthesis' in window)) {
      setUnsupported(true)
      return
    }
    if (isPlaying) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(report)
    utterance.lang = locale === 'ca' ? 'ca-ES' : 'es-ES'
    utterance.onend = () => setIsPlaying(false)
    utterance.onerror = () => setIsPlaying(false)
    window.speechSynthesis.speak(utterance)
    setIsPlaying(true)
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
      >
        {isPlaying ? (
          <Square size={16} fill="currentColor" aria-hidden="true" />
        ) : (
          <Headphones size={17} aria-hidden="true" />
        )}
        {isPlaying ? stopLabel : playLabel}
      </button>
      {isPlaying ? (
        <p className="mt-2 text-xs text-emerald-700">{playingLabel}</p>
      ) : null}
      {unsupported ? (
        <p className="mt-2 text-xs text-rose-700">{unsupportedLabel}</p>
      ) : null}
    </div>
  )
}
