/**
 * Watch-Together — socket.io mini-service.
 *
 * Runs on a fixed port (3001) and manages ephemeral "rooms" identified by a
 * 6-character code (uppercase A-Z0-9, ambiguous chars I/O/0/1 excluded). Rooms
 * are stored entirely in memory and are cleaned up after 2 hours of
 * inactivity or when their last peer leaves.
 *
 * Event flow:
 *   room:create  → creator becomes host, returns { roomCode }
 *   room:join    → peer joins a room, returns { ok, roomCode, peerCount, currentSlide }
 *   slide:sync   → host-only; updates room.currentSlide and emits
 *                  `slide:advance` { slideIndex } to all OTHER peers
 *   slide:play   → host-only; emits `slide:play` to all other peers
 *   slide:pause  → host-only; emits `slide:pause` to all other peers
 *   peer:leave   → removes the calling socket from its room
 *   disconnect   → same as peer:leave (auto cleanup)
 *
 * The Next.js client connects via the Caddy gateway using
 * `io('/?XTransformPort=3001')` — never `http://localhost:3001` directly.
 */

import { createServer } from 'node:http'
import cors from 'cors'
import { Server, type Socket } from 'socket.io'

// ─── Configuration ───────────────────────────────────────────────────────
// Port is HARDCODED per spec — not read from env.
const PORT = 3001

// The app origin. Defaults to the dev server; can be overridden via env.
const APP_URL = process.env.APP_URL ?? 'http://localhost:3000'

// Allowed CORS origins (deduped). We always allow the configured APP_URL plus
// the common localhost variants so the dev server can reach us during local
// development.
const allowedOrigins: string[] = Array.from(
  new Set(
    [
      APP_URL,
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ].filter(Boolean) as string[],
  ),
)

// Room code alphabet — excludes ambiguous characters I, O, 0, 1.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6
const ROOM_TIMEOUT_MS = 2 * 60 * 60 * 1000 // 2 hours of inactivity
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000 // check every 5 minutes

// ─── Room state ───────────────────────────────────────────────────────────
interface Room {
  /** Socket id of the host (the creator). Has authority to sync slides. */
  hostId: string
  /** All socket ids currently in the room, including the host. */
  peers: Set<string>
  /** Last slide index broadcast by the host. New joiners sync to this. */
  currentSlide: number
  /** Last epoch-ms timestamp of any activity in this room. */
  lastActivity: number
}

const rooms = new Map<string, Room>()

// ─── Helpers ──────────────────────────────────────────────────────────────
function generateRoomCode(): string {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]
  }
  // Re-roll on collision (extremely unlikely with 30^6 ≈ 729M codes).
  if (rooms.has(code)) return generateRoomCode()
  return code
}

function normalizeCode(input: unknown): string | null {
  if (typeof input !== 'string') return null
  const upper = input.trim().toUpperCase()
  if (upper.length !== CODE_LENGTH) return null
  // Validate against the alphabet so we reject malformed codes early.
  for (const ch of upper) {
    if (!CODE_ALPHABET.includes(ch)) return null
  }
  return upper
}

/** Remove a socket from whatever room it was in and clean up. */
function cleanupSocket(socket: Socket): void {
  const roomCode: string | undefined = socket.data?.roomCode
  if (!roomCode) return
  const room = rooms.get(roomCode)
  if (room) {
    room.peers.delete(socket.id)
    // If the host left, promote the next remaining peer (or drop the room).
    if (room.hostId === socket.id) {
      const next = room.peers.values().next().value
      if (typeof next === 'string') {
        room.hostId = next
        room.lastActivity = Date.now()
        io.to(roomCode).emit('host:changed', { hostId: next })
      } else {
        rooms.delete(roomCode)
      }
    } else {
      // Still have peers — notify them.
      io.to(roomCode).emit('peer:left', {
        peerId: socket.id,
        peerCount: room.peers.size,
      })
    }
  }
  socket.leave(roomCode)
  socket.data.roomCode = undefined
}

// ─── HTTP + socket.io setup ───────────────────────────────────────────────
const httpServer = createServer()

// Apply the `cors` middleware to direct HTTP requests (used by the optional
// /health endpoint). socket.io has its own CORS config below.
const corsMiddleware = cors({
  origin(origin, cb) {
    // Allow same-origin / no-origin (curl, server-side) requests.
    if (!origin || allowedOrigins.includes(origin)) {
      cb(null, true)
    } else {
      cb(new Error(`Origin ${origin} not allowed by CORS`))
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
})

httpServer.on('request', (req, res) => {
  corsMiddleware(req, res, () => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(
        JSON.stringify({ ok: true, rooms: rooms.size, port: PORT }),
      )
      return
    }
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Not found' }))
  })
})

const io = new Server(httpServer, {
  // socket.io's own CORS — allows the Engine.IO handshake / upgrades from
  // the app origin.
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  // Caddy forwards with `?XTransformPort=3001` in the query. We accept any
  // path (the gateway rewrites to `/`) so the client can use `io('/?…')`.
  allowRequest: (_req, cb) => cb(null, true),
})

io.on('connection', (socket: Socket) => {
  console.log('[watch-together] connected', socket.id)

  // ─── room:create ───────────────────────────────────────────────────
  socket.on('room:create', (cb?: (r: { roomCode: string }) => void) => {
    // If this socket was already in a room, leave it first.
    cleanupSocket(socket)

    const roomCode = generateRoomCode()
    const room: Room = {
      hostId: socket.id,
      peers: new Set([socket.id]),
      currentSlide: 0,
      lastActivity: Date.now(),
    }
    rooms.set(roomCode, room)
    socket.join(roomCode)
    socket.data.roomCode = roomCode
    socket.data.isHost = true
    console.log(
      '[watch-together] room created',
      roomCode,
      'host=',
      socket.id,
    )
    cb?.({ roomCode })
  })

  // ─── room:join ─────────────────────────────────────────────────────
  socket.on(
    'room:join',
    (
      payload: { roomCode?: string } | undefined,
      cb?: (r: {
        ok: boolean
        roomCode?: string
        peerCount?: number
        currentSlide?: number
        isHost?: boolean
        error?: string
      }) => void,
    ) => {
      const roomCode = normalizeCode(payload?.roomCode)
      if (!roomCode || !rooms.has(roomCode)) {
        cb?.({ ok: false, error: 'Room not found' })
        return
      }
      // If this socket was already in another room, leave it first.
      cleanupSocket(socket)

      const room = rooms.get(roomCode)!
      room.peers.add(socket.id)
      room.lastActivity = Date.now()
      socket.join(roomCode)
      socket.data.roomCode = roomCode
      socket.data.isHost = false

      // Tell the room a peer joined.
      socket.to(roomCode).emit('peer:joined', {
        peerId: socket.id,
        peerCount: room.peers.size,
      })

      console.log(
        '[watch-together] peer joined',
        roomCode,
        'peer=',
        socket.id,
        'count=',
        room.peers.size,
      )
      cb?.({
        ok: true,
        roomCode,
        peerCount: room.peers.size,
        currentSlide: room.currentSlide,
        isHost: false,
      })
    },
  )

  // ─── slide:sync (host only) ────────────────────────────────────────
  socket.on(
    'slide:sync',
    (payload: { roomCode?: string; slideIndex?: number } | undefined) => {
      const roomCode = normalizeCode(payload?.roomCode)
      const slideIndex = payload?.slideIndex
      if (!roomCode || typeof slideIndex !== 'number') return
      const room = rooms.get(roomCode)
      if (!room) return
      if (room.hostId !== socket.id) return // only the host may sync
      room.currentSlide = slideIndex
      room.lastActivity = Date.now()
      // Broadcast to everyone else in the room.
      socket.to(roomCode).emit('slide:advance', { slideIndex })
    },
  )

  // ─── slide:play / slide:pause (host only) ──────────────────────────
  const broadcastPlayback = (
    payload: { roomCode?: string } | undefined,
    event: 'slide:play' | 'slide:pause',
  ): void => {
    const roomCode = normalizeCode(payload?.roomCode)
    if (!roomCode) return
    const room = rooms.get(roomCode)
    if (!room || room.hostId !== socket.id) return
    room.lastActivity = Date.now()
    socket.to(roomCode).emit(event)
  }

  socket.on('slide:play', (p: { roomCode?: string } | undefined) =>
    broadcastPlayback(p, 'slide:play'),
  )
  socket.on('slide:pause', (p: { roomCode?: string } | undefined) =>
    broadcastPlayback(p, 'slide:pause'),
  )

  // ─── peer:leave ────────────────────────────────────────────────────
  socket.on('peer:leave', () => {
    cleanupSocket(socket)
  })

  // ─── disconnect ────────────────────────────────────────────────────
  socket.on('disconnect', (reason: string) => {
    console.log('[watch-together] disconnected', socket.id, 'reason=', reason)
    cleanupSocket(socket)
  })
})

// ─── Periodic cleanup ─────────────────────────────────────────────────────
setInterval(() => {
  const now = Date.now()
  let removed = 0
  for (const [code, room] of rooms) {
    const inactive = now - room.lastActivity > ROOM_TIMEOUT_MS
    const empty = room.peers.size === 0
    if (inactive || empty) {
      rooms.delete(code)
      removed++
      console.log(
        '[watch-together] expired room',
        code,
        empty ? '(empty)' : '(inactive)',
      )
    }
  }
  if (removed > 0) {
    console.log(
      '[watch-together] cleanup removed',
      removed,
      'rooms,',
      rooms.size,
      'remaining',
    )
  }
}, CLEANUP_INTERVAL_MS)

// ─── Boot ─────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`[watch-together] socket.io server listening on :${PORT}`)
  console.log('[watch-together] CORS allowed origins:', allowedOrigins)
})

// Graceful shutdown — close the server when the process is killed.
process.on('SIGINT', () => {
  console.log('[watch-together] SIGINT — shutting down')
  io.close(() => {
    httpServer.close(() => {
      process.exit(0)
    })
  })
})
process.on('SIGTERM', () => {
  console.log('[watch-together] SIGTERM — shutting down')
  io.close(() => {
    httpServer.close(() => {
      process.exit(0)
    })
  })
})
