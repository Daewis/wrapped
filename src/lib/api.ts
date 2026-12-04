import { NextResponse } from 'next/server'
import { ZodError } from 'zod'

/**
 * Central API helpers — every route returns the same error shape so the
 * client can render errors uniformly:
 *
 *   { error: { code: 'NOT_FOUND', message: '…', fields?: {...} } }
 */

type ErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'RATE_LIMITED'
  | 'SERVICE_UNAVAILABLE'
  | 'INTERNAL'

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  RATE_LIMITED: 429,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL: 500,
}

export class ApiError extends Error {
  code: ErrorCode
  fields?: Record<string, string[]>
  constructor(code: ErrorCode, message: string, fields?: Record<string, string[]>) {
    super(message)
    this.code = code
    this.fields = fields
  }
}

export function jsonError(
  code: ErrorCode,
  message: string,
  fields?: Record<string, string[]>,
) {
  return NextResponse.json(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status: STATUS_BY_CODE[code] },
  )
}

export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status })
}

export function handleApiError(err: unknown) {
  if (err instanceof ApiError) {
    return jsonError(err.code, err.message, err.fields)
  }
  if (err instanceof ZodError) {
    return jsonError('UNPROCESSABLE', 'Validation failed', err.flatten().fieldErrors)
  }
  // Prisma unique constraint
  if (typeof err === 'object' && err !== null && 'code' in err && (err as { code: string }).code === 'P2002') {
    return jsonError('CONFLICT', 'That already exists. Try a different value.')
  }
  console.error('[api] unhandled error', err)
  return jsonError('INTERNAL', 'Something went wrong on our end.')
}
