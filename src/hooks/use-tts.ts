'use client'

import * as React from 'react'

/**
 * useTts — text-to-speech wrapper around the Web Speech API.
 *
 * Returns:
 *   - speaking: boolean
 *   - supported: boolean (false on browsers without speechSynthesis)
 *   - speak(text, opts?): void — cancels any in-flight utterance first
 *   - stop(): void
 *
 * The hook cleans up on unmount so a navigated-away slide does not keep
 * reading. Respects prefers-reduced-motion by default — callers can opt out
 * by passing { force: true }.
 */

type SpeakOpts = {
  rate?: number
  pitch?: number
  volume?: number
  voiceURI?: string
  force?: boolean
}

export function useTts() {
  const [speaking, setSpeaking] = React.useState(false)
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window

  const stop = React.useCallback(() => {
    if (!supported) return
    window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [supported])

  const speak = React.useCallback(
    (text: string, opts: SpeakOpts = {}) => {
      if (!supported || !text) return
      if (
        !opts.force &&
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return
      }
      window.speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(text)
      u.rate = opts.rate ?? 0.95
      u.pitch = opts.pitch ?? 1
      u.volume = opts.volume ?? 1
      if (opts.voiceURI) {
        const v = window.speechSynthesis
          .getVoices()
          .find((voice) => voice.voiceURI === opts.voiceURI)
        if (v) u.voice = v
      }
      u.onstart = () => setSpeaking(true)
      u.onend = () => setSpeaking(false)
      u.onerror = () => setSpeaking(false)
      window.speechSynthesis.speak(u)
    },
    [supported],
  )

  React.useEffect(() => {
    return () => {
      if (supported) window.speechSynthesis.cancel()
    }
  }, [supported])

  return { speaking, supported, speak, stop }
}
