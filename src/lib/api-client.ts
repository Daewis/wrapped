/**
 * Thin fetch wrapper for the Wrapped API.
 *
 * - Adds same-origin credentials (so the NextAuth cookie is sent).
 * - Throws a typed ApiClientError on non-2xx responses so React Query's
 *   onError can read `.code`, `.message`, `.fields`.
 * - Returns parsed JSON; callers do not need to handle res.json() themselves.
 */

export class ApiClientError extends Error {
  code: string
  status: number
  fields?: Record<string, string[]>
  constructor(code: string, message: string, status: number, fields?: Record<string, string[]>) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
  }
}

type Options = Omit<RequestInit, 'body'> & {
  body?: unknown
  /** Send with credentials (default true — we want the auth cookie). */
  credentials?: boolean
}

const BASE = '' // All routes are same-origin under the Next.js app.

export async function api<T = unknown>(
  path: string,
  opts: Options = {},
): Promise<T> {
  const { body, headers, credentials = true, ...rest } = opts
  const init: RequestInit = {
    ...rest,
    credentials: credentials ? 'same-origin' : 'omit',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(headers as Record<string, string> | undefined),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  }
  const res = await fetch(BASE + path, init)
  const text = await res.text()
  const json = text ? JSON.parse(text) : null
  if (!res.ok) {
    const err = json?.error ?? { code: 'INTERNAL', message: 'Something went wrong.' }
    throw new ApiClientError(err.code, err.message, res.status, err.fields)
  }
  return json as T
}

// ─── Typed endpoints ───────────────────────────────────────────────────────

export const apiAuth = {
  register: (input: { name: string; email: string; password: string }) =>
    api<{ user: { id: string; email: string; name: string | null } }>('/api/auth/register', {
      method: 'POST',
      body: input,
    }),
  me: () => api<{ user: { id: string; email: string; name: string | null } | null }>('/api/me'),
  signOut: () => api<{ ok: true }>('/api/auth/signout', { method: 'POST' }),
}

export const apiWrapped = {
  list: () => api<{ wrappeds: any[] }>('/api/wrapped'),
  create: (input: { title: string; occasion: string; templateId: string }) =>
    api<{ wrapped: any }>('/api/wrapped', { method: 'POST', body: input }),
  get: (id: string) => api<{ wrapped: any }>(`/api/wrapped/${id}`),
  update: (id: string, input: any) =>
    api<{ wrapped: any }>(`/api/wrapped/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => api<{ ok: true }>(`/api/wrapped/${id}`, { method: 'DELETE' }),
}

export const apiSlides = {
  list: (wrappedId: string) => api<{ slides: any[] }>(`/api/wrapped/${wrappedId}/slides`),
  create: (wrappedId: string, input: any) =>
    api<{ slide: any }>(`/api/wrapped/${wrappedId}/slides`, { method: 'POST', body: input }),
  update: (slideId: string, input: any) =>
    api<{ slide: any }>(`/api/slides/${slideId}`, { method: 'PATCH', body: input }),
  remove: (slideId: string) => api<{ ok: true }>(`/api/slides/${slideId}`, { method: 'DELETE' }),
  reorder: (wrappedId: string, order: string[]) =>
    api<{ slides: any[] }>(`/api/wrapped/${wrappedId}/slides/reorder`, {
      method: 'PUT',
      body: { order },
    }),
}

export const apiUpload = {
  sign: (input: { folder: string; type: 'image' | 'video' | 'audio'; sizeBytes: number }) =>
    api<{ signed: any; maxBytes: number }>('/api/upload/sign', { method: 'POST', body: input }),
}

export const apiPublic = {
  get: (slug: string) => api<{ wrapped: any; isSealed?: boolean; requiresPassword?: boolean }>(
    `/api/public/${slug}`,
  ),
  unlockPassword: (slug: string, password: string) =>
    api<{ ok: true }>(`/api/public/${slug}/unlock-password`, {
      method: 'POST',
      body: { password },
    }),
}
