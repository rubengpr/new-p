'use client'

import { useRef, useState } from 'react'
import { Headphones, Square } from 'lucide-react'

type AudioReportButtonProps = {
  runId: string
  playLabel: string
  playingLabel: string
  stopLabel: string
  unsupportedLabel: string
}

export function AudioReportButton({
  runId,
  playLabel,
  playingLabel,
  stopLabel,
  unsupportedLabel,
}: AudioReportButtonProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [unsupported, setUnsupported] = useState(false)

  function stop() {
    audioRef.current?.pause()
    audioRef.current = null
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = null
    setIsPlaying(false)
  }

  async function toggle() {
    if (isPlaying) {
      stop()
      return
    }
    setUnsupported(false)
    setIsPlaying(true)
    try {
      const response = await fetch('/api/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runId }),
      })
      if (!response.ok) throw new Error('Audio unavailable')
      const objectUrl = URL.createObjectURL(await response.blob())
      objectUrlRef.current = objectUrl
      const audio = new Audio(objectUrl)
      audioRef.current = audio
      audio.onended = stop
      audio.onerror = () => {
        setUnsupported(true)
        stop()
      }
      await audio.play()
    } catch {
      setUnsupported(true)
      stop()
    }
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
