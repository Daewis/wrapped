'use client'

import * as React from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * AmbientSound — procedural ambient audio beds per occasion.
 *
 * Uses the Web Audio API to generate soft, looping soundscapes without
 * needing any audio files. Each occasion maps to a different synthesis:
 *
 *   year        → warm pad (two detuned oscillators + lowpass filter)
 *   christmas   → soft "bell" tones (sine wave arpeggios in a major scale)
 *   newYear     → airy shimmer (high-frequency sine + slow LFO)
 *   birthday    → gentle marimba (triangle wave plucks)
 *   anniversary → warm pad with slow vibrato
 *   graduation  → soft horn (sawtooth + lowpass)
 *   custom      → warm pad (same as year)
 *
 * Browsers require a user gesture before audio can play, so the sound is
 * muted by default and toggled on via the volume button. The toggle
 * persists in localStorage so a viewer's choice is remembered.
 *
 * Respects prefers-reduced-motion: when set, the toggle is hidden and no
 * audio is generated.
 */

export type Soundscape =
  | 'pad'
  | 'bells'
  | 'shimmer'
  | 'marimba'
  | 'horn'

type AudioCtx = AudioContext & { _nodes?: AudioNode[] }

const SCALES: Record<string, number[]> = {
  // C major pentatonic — pleasant, no dissonance
  pentatonic: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  // C major
  major: [261.63, 329.63, 392.0, 523.25],
}

// ─── Soundscape builders (module scope — pure functions of ctx + out + refs) ─

type NodesRef = React.MutableRefObject<AudioNode[]>
type IntervalRef = React.MutableRefObject<ReturnType<typeof setInterval> | null>

function buildPad(ctx: AudioCtx, out: GainNode, nodesRef: NodesRef) {
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 800
  filter.Q.value = 0.5
  filter.connect(out)
  nodesRef.current.push(filter)

  for (const detune of [-7, 7]) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = 220
    osc.detune.value = detune
    const g = ctx.createGain()
    g.gain.value = 0.5
    osc.connect(g).connect(filter)
    osc.start()
    nodesRef.current.push(osc, g)
  }

  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 0.08
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 200
  lfo.connect(lfoGain).connect(filter.frequency)
  lfo.start()
  nodesRef.current.push(lfo, lfoGain)
}

function buildBells(ctx: AudioCtx, out: GainNode, _nodesRef: NodesRef, intervalRef: IntervalRef) {
  const notes = SCALES.major
  intervalRef.current = setInterval(() => {
    const freq = notes[Math.floor(Math.random() * notes.length)]
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const g = ctx.createGain()
    g.gain.value = 0
    g.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 0.05)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.5)
    osc.connect(g).connect(out)
    osc.start()
    osc.stop(ctx.currentTime + 2.6)
  }, 1800)
}

function buildShimmer(ctx: AudioCtx, out: GainNode, nodesRef: NodesRef) {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = 880
  const g = ctx.createGain()
  g.gain.value = 0.08
  osc.connect(g).connect(out)
  osc.start()
  nodesRef.current.push(osc, g)

  const lfo = ctx.createOscillator()
  lfo.type = 'sine'
  lfo.frequency.value = 0.3
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 0.05
  lfo.connect(lfoGain).connect(g.gain)
  lfo.start()
  nodesRef.current.push(lfo, lfoGain)
}

function buildMarimba(ctx: AudioCtx, out: GainNode, _nodesRef: NodesRef, intervalRef: IntervalRef) {
  const notes = SCALES.pentatonic
  intervalRef.current = setInterval(() => {
    const freq = notes[Math.floor(Math.random() * notes.length)]
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = freq
    const g = ctx.createGain()
    g.gain.value = 0
    g.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.02)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2)
    osc.connect(g).connect(out)
    osc.start()
    osc.stop(ctx.currentTime + 1.3)
  }, 1200)
}

function buildHorn(ctx: AudioCtx, out: GainNode, nodesRef: NodesRef) {
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 600
  filter.Q.value = 1
  filter.connect(out)
  nodesRef.current.push(filter)

  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = 165
  const g = ctx.createGain()
  g.gain.value = 0.4
  osc.connect(g).connect(filter)
  osc.start()
  nodesRef.current.push(osc, g)
}

export function AmbientSound({
  soundscape = 'pad',
  className,
}: {
  soundscape?: Soundscape
  className?: string
}) {
  const [enabled, setEnabled] = React.useState(false)
  const [supported, setSupported] = React.useState(true)
  const ctxRef = React.useRef<AudioCtx | null>(null)
  const nodesRef = React.useRef<AudioNode[]>([])
  const intervalRef = React.useRef<ReturnType<typeof setInterval> | null>(null)

  // Check support + restore preference.
  React.useEffect(() => {
    if (typeof window === 'undefined') return
    if (typeof AudioContext === 'undefined' && typeof (window as any).webkitAudioContext === 'undefined') {
      setSupported(false)
      return
    }
    // Respect reduced-motion users — ambient sound counts as motion.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSupported(false)
      return
    }
    const stored = window.localStorage.getItem('wrapped-ambient-sound')
    if (stored === 'on') setEnabled(true)
  }, [])

  // Audio helpers — defined with useCallback so the effect below can depend
  // on them without tripping the "accessed before declared" rule.
  const ensureCtx = React.useCallback((): AudioCtx | null => {
    if (typeof window === 'undefined') return null
    const Ctor = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!Ctor) return null
    if (!ctxRef.current) {
      ctxRef.current = new Ctor() as AudioCtx
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume()
    }
    return ctxRef.current
  }, [])

  const stopAll = React.useCallback(() => {
    const ctx = ctxRef.current
    if (ctx) {
      for (const node of nodesRef.current) {
        try {
          if (node instanceof OscillatorNode) node.stop()
          node.disconnect()
        } catch {}
      }
    }
    nodesRef.current = []
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const startSoundscape = React.useCallback(() => {
    const ctx = ensureCtx()
    if (!ctx) return
    stopAll()

    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 1.5)
    nodesRef.current.push(master)

    switch (soundscape) {
      case 'pad':
        buildPad(ctx, master, nodesRef)
        break
      case 'bells':
        buildBells(ctx, master, nodesRef, intervalRef)
        break
      case 'shimmer':
        buildShimmer(ctx, master, nodesRef)
        break
      case 'marimba':
        buildMarimba(ctx, master, nodesRef, intervalRef)
        break
      case 'horn':
        buildHorn(ctx, master, nodesRef)
        break
    }
  }, [ensureCtx, stopAll, soundscape])

  // Start / stop the soundscape when `enabled` toggles.
  React.useEffect(() => {
    if (!enabled) {
      stopAll()
      return
    }
    startSoundscape()
    return stopAll
  }, [enabled, startSoundscape, stopAll])

  const toggle = () => {
    const next = !enabled
    setEnabled(next)
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('wrapped-ambient-sound', next ? 'on' : 'off')
    }
  }

  if (!supported) return null

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute ambient sound' : 'Play ambient sound'}
      className={cn(
        'grid place-items-center rounded-full backdrop-blur-sm transition',
        'h-10 w-10 min-h-[40px] min-w-[40px]',
        'bg-black/40 text-white hover:bg-black/55',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60',
        className,
      )}
    >
      {enabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
    </button>
  )
}
