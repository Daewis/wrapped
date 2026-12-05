'use client'

/**
 * useWatchTogether — React hook that wraps socket.io-client and exposes a
 * small imperative API for the "watch-together" feature.
 *
 * ────────────────────────────────────────────────────────────────────────
 *  Connection model
 * ────────────────────────────────────────────────────────────────────────
 *  The client connects through the Caddy gateway using
 *
 *      io('/?XTransformPort=3001')
 *
 *  NEVER to `http://localhost:3001` directly. Caddy inspects the
 *  `XTransformPort` query param and forwards the request to port 3001 where
 *  the watch-together mini-service listens.
 *
 * ────────────────────────────────────────────────────────────────────────
 *  Lifecycle
 * ────────────────────────────────────────────────────────────────────────
 *  - On mount, a single socket is created via `useRef` and connected.
 *  - If a `roomCode` is found in `localStorage` from a previous session, we
 *    attempt to re-join that room automatically (as a peer — host status is
 *    not preserved across reloads because the server reassigns hosts).
 *  - On unmount, the socket is disconnected.
 *
 * ────────────────────────────────────────────────────────────────────────
 *  Public API
 * ────────────────────────────────────────────────────────────────────────
 *  - connected  : boolean            — socket is open
 *  - roomCode   : string | null      — current room, or null
 *  - isHost     : boolean            — true if THIS client is the host
 *  - currentSlide : number           — last slide index received from host
 *  - peerCount  : number             — number of peers in the room
 *  - createRoom(): Promise<string>   — create + become host; returns code
 *  - joinRoom(code): Promise<boolean>— join an existing room
 *  - leaveRoom() : void              — leave the current room
 *  - syncSlide(i): void              — host-only; broadcast slide index
 *  - play() / pause()                — host-only; broadcast playback state
 *  - onSlideAdvance(cb)              — peer; called when host advances
 *  - onPlay(cb) / onPause(cb)        — peer; called on host play/pause
 *  - onPeerCountChange(cb)           — called when peer count changes
 *
 *  The provider (`WatchTogetherProvider` in
 *  `src/components/viewer/watch-together-provider.tsx`) calls
 *  `useWatchTogetherEngine()` once and shares the result via React context.
 *  Consumers call `useWatchTogether()` to read from that context.
 */

import * as React from 'react'
import { io, type Socket } from 'socket.io-client'

// ─── Types ────────────────────────────────────────────────────────────────
export interface WatchTogetherAPI {
  connected: boolean
  roomCode: string | null
  isHost: boolean
  currentSlide: number
  peerCount: number
  createRoom: () => Promise<string>
  joinRoom: (code: string) => Promise<boolean>
  leaveRoom: () => void
  syncSlide: (index: number) => void
  play: () => void
  pause: () => void
  onSlideAdvance: (cb: (index: number) => void) => () => void
  onPlay: (cb: () => void) => () => void
  onPause: (cb: () => void) => () => void
  onPeerCountChange: (cb: (count: number) => void) => () => void
}

interface RoomCreateAck {
  roomCode: string
}
interface RoomJoinAck {
  ok: boolean
  roomCode?: string
  peerCount?: number
  currentSlide?: number
  isHost?: boolean
  error?: string
}

// ─── Constants ────────────────────────────────────────────────────────────
const WATCH_PORT = 3001
const STORAGE_KEY = 'wrapped:wt-room'
const SOCKET_URI = `/?XTransformPort=${WATCH_PORT}`

// ─── Context ──────────────────────────────────────────────────────────────
const WatchTogetherContext = React.createContext<WatchTogetherAPI | null>(null)

/**
 * Read the watch-together API from context. MUST be called inside a
 * `<WatchTogetherProvider>`.
 */
export function useWatchTogether(): WatchTogetherAPI {
  const ctx = React.useContext(WatchTogetherContext)
  if (!ctx) {
    throw new Error(
      'useWatchTogether() must be used inside <WatchTogetherProvider>',
    )
  }
  return ctx
}

/** The context object, exported so the provider can wire it up. */
export const _WatchTogetherContext = WatchTogetherContext

// ─── Persistence helpers ──────────────────────────────────────────────────
function loadStoredRoomCode(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    if (v && /^[A-Z2-9]{6}$/.test(v)) return v
  } catch {
    // localStorage may be unavailable (private mode, etc.) — ignore.
  }
  return null
}

function storeRoomCode(code: string | null): void {
  if (typeof window === 'undefined') return
  try {
    if (code) window.localStorage.setItem(STORAGE_KEY, code)
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

// ─── Engine hook ──────────────────────────────────────────────────────────
/**
 * Internal hook that owns the socket instance and connection lifecycle.
 * Called once by `<WatchTogetherProvider>` and shared via context.
 */
export function useWatchTogetherEngine(): WatchTogetherAPI {
  const socketRef = React.useRef<Socket | null>(null)

  const [connected, setConnected] = React.useState(false)
  const [roomCode, setRoomCode] = React.useState<string | null>(null)
  const [isHost, setIsHost] = React.useState(false)
  const [currentSlide, setCurrentSlide] = React.useState(0)
  const [peerCount, setPeerCount] = React.useState(0)

  // ── Callback registries (so callers can subscribe/unsubscribe) ──────
  const slideAdvanceCbRef = React.useRef<((index: number) => void) | null>(null)
  const playCbRef = React.useRef<(() => void) | null>(null)
  const pauseCbRef = React.useRef<(() => void) | null>(null)
  const peerCountCbRef = React.useRef<((count: number) => void) | null>(null)

  // ── Connect on mount, disconnect on unmount ─────────────────────────
  React.useEffect(() => {
    const socket = io(SOCKET_URI, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 5000,
    })
    socketRef.current = socket

    const onConnect = () => setConnected(true)
    const onDisconnect = () => setConnected(false)

    // Peer events — server → client
    const onSlideAdvance = (payload: { slideIndex?: number } | number) => {
      // Tolerate both { slideIndex } and a bare number.
      const idx = typeof payload === 'number' ? payload : payload?.slideIndex
      if (typeof idx === 'number') {
        setCurrentSlide(idx)
        slideAdvanceCbRef.current?.(idx)
      }
    }
    const onPlay = () => playCbRef.current?.()
    const onPause = () => pauseCbRef.current?.()
    const onPeerJoined = (p: { peerCount?: number }) => {
      if (typeof p?.peerCount === 'number') {
        setPeerCount(p.peerCount)
        peerCountCbRef.current?.(p.peerCount)
      }
    }
    const onPeerLeft = (p: { peerCount?: number }) => {
      if (typeof p?.peerCount === 'number') {
        setPeerCount(p.peerCount)
        peerCountCbRef.current?.(p.peerCount)
      }
    }
    const onHostChanged = (p: { hostId?: string }) => {
      // If we became the host, flip isHost. Otherwise we're a peer.
      if (p?.hostId && socket.id && p.hostId === socket.id) {
        setIsHost(true)
      } else {
        setIsHost(false)
      }
    }

    socket.on('connect', onConnect)
    socket.on('disconnect', onDisconnect)
    socket.on('slide:advance', onSlideAdvance)
    socket.on('slide:play', onPlay)
    socket.on('slide:pause', onPause)
    socket.on('peer:joined', onPeerJoined)
    socket.on('peer:left', onPeerLeft)
    socket.on('host:changed', onHostChanged)

    // ── Auto-rejoin if a roomCode was persisted from a previous session ──
    const stored = loadStoredRoomCode()
    if (stored) {
      // We can't be sure the room still exists or that we were the host —
      // attempt to rejoin as a peer. If it fails, clear the stored code.
      const rejoin = () => {
        socket.emit('room:join', { roomCode: stored }, (ack: RoomJoinAck) => {
          if (ack?.ok && ack.roomCode) {
            setRoomCode(ack.roomCode)
            setIsHost(false)
            setPeerCount(ack.peerCount ?? 1)
            if (typeof ack.currentSlide === 'number') {
              setCurrentSlide(ack.currentSlide)
            }
          } else {
            storeRoomCode(null)
          }
          // Only attempt once.
          socket.off('connect', rejoin)
        })
      }
      if (socket.connected) rejoin()
      else socket.on('connect', rejoin)
    }

    return () => {
      socket.off('connect', onConnect)
      socket.off('disconnect', onDisconnect)
      socket.off('slide:advance', onSlideAdvance)
      socket.off('slide:play', onPlay)
      socket.off('slide:pause', onPause)
      socket.off('peer:joined', onPeerJoined)
      socket.off('peer:left', onPeerLeft)
      socket.off('host:changed', onHostChanged)
      socket.disconnect()
      socketRef.current = null
    }
  }, [])

  // ── Imperative actions ──────────────────────────────────────────────
  const createRoom = React.useCallback((): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      const socket = socketRef.current
      if (!socket) {
        reject(new Error('Socket not initialized'))
        return
      }
      const onAck = (ack: RoomCreateAck) => {
        if (!ack?.roomCode) {
          reject(new Error('Server did not return a room code'))
          return
        }
        setRoomCode(ack.roomCode)
        setIsHost(true)
        setPeerCount(1)
        setCurrentSlide(0)
        storeRoomCode(ack.roomCode)
        resolve(ack.roomCode)
      }
      // If the socket isn't connected yet, wait for connect first.
      if (socket.connected) {
        socket.emit('room:create', onAck)
      } else {
        socket.once('connect', () => socket.emit('room:create', onAck))
      }
    })
  }, [])

  const joinRoom = React.useCallback((code: string): Promise<boolean> => {
    return new Promise<boolean>((resolve, reject) => {
      const socket = socketRef.current
      if (!socket) {
        reject(new Error('Socket not initialized'))
        return
      }
      const normalized = code.trim().toUpperCase()
      const onAck = (ack: RoomJoinAck) => {
        if (ack?.ok && ack.roomCode) {
          setRoomCode(ack.roomCode)
          setIsHost(Boolean(ack.isHost))
          setPeerCount(ack.peerCount ?? 1)
          if (typeof ack.currentSlide === 'number') {
            setCurrentSlide(ack.currentSlide)
          }
          storeRoomCode(ack.roomCode)
          resolve(true)
        } else {
          storeRoomCode(null)
          resolve(false)
        }
      }
      if (socket.connected) {
        socket.emit('room:join', { roomCode: normalized }, onAck)
      } else {
        socket.once('connect', () =>
          socket.emit('room:join', { roomCode: normalized }, onAck),
        )
      }
    })
  }, [])

  const leaveRoom = React.useCallback(() => {
    const socket = socketRef.current
    if (!socket) return
    socket.emit('peer:leave')
    setRoomCode(null)
    setIsHost(false)
    setCurrentSlide(0)
    setPeerCount(0)
    storeRoomCode(null)
  }, [])

  const syncSlide = React.useCallback(
    (index: number) => {
      const socket = socketRef.current
      if (!socket || !roomCode) return
      socket.emit('slide:sync', { roomCode, slideIndex: index })
    },
    [roomCode],
  )

  const play = React.useCallback(() => {
    const socket = socketRef.current
    if (!socket || !roomCode) return
    socket.emit('slide:play', { roomCode })
  }, [roomCode])

  const pause = React.useCallback(() => {
    const socket = socketRef.current
    if (!socket || !roomCode) return
    socket.emit('slide:pause', { roomCode })
  }, [roomCode])

  // ── Subscription helpers ────────────────────────────────────────────
  const onSlideAdvance = React.useCallback((cb: (index: number) => void) => {
    slideAdvanceCbRef.current = cb
    return () => {
      if (slideAdvanceCbRef.current === cb) slideAdvanceCbRef.current = null
    }
  }, [])
  const onPlay = React.useCallback((cb: () => void) => {
    playCbRef.current = cb
    return () => {
      if (playCbRef.current === cb) playCbRef.current = null
    }
  }, [])
  const onPause = React.useCallback((cb: () => void) => {
    pauseCbRef.current = cb
    return () => {
      if (pauseCbRef.current === cb) pauseCbRef.current = null
    }
  }, [])
  const onPeerCountChange = React.useCallback(
    (cb: (count: number) => void) => {
      peerCountCbRef.current = cb
      return () => {
        if (peerCountCbRef.current === cb) peerCountCbRef.current = null
      }
    },
    [],
  )

  return React.useMemo<WatchTogetherAPI>(
    () => ({
      connected,
      roomCode,
      isHost,
      currentSlide,
      peerCount,
      createRoom,
      joinRoom,
      leaveRoom,
      syncSlide,
      play,
      pause,
      onSlideAdvance,
      onPlay,
      onPause,
      onPeerCountChange,
    }),
    [
      connected,
      roomCode,
      isHost,
      currentSlide,
      peerCount,
      createRoom,
      joinRoom,
      leaveRoom,
      syncSlide,
      play,
      pause,
      onSlideAdvance,
      onPlay,
      onPause,
      onPeerCountChange,
    ],
  )
}
