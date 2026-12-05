'use client'

import {
  useQuery,
  useMutation,
  useQueryClient,
  type UseQueryOptions,
} from '@tanstack/react-query'
import { apiAuth, apiWrapped, apiSlides, apiUpload, apiPublic, ApiClientError } from '@/lib/api-client'

export const queryKeys = {
  me: ['me'] as const,
  wrappedList: ['wrapped', 'list'] as const,
  wrapped: (id: string) => ['wrapped', id] as const,
  slides: (wrappedId: string) => ['wrapped', wrappedId, 'slides'] as const,
  public: (slug: string) => ['public', slug] as const,
}

// ─── Auth ────────────────────────────────────────────────────────────────

export function useMe(opts?: Omit<UseQueryOptions<{ user: any }>, 'queryKey' | 'queryFn'>) {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiAuth.me(),
    retry: false,
    staleTime: 60_000,
    ...opts,
  })
}

export function useRegister() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiAuth.register,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.me }),
  })
}

// ─── Wrapped ─────────────────────────────────────────────────────────────

export function useWrappedList() {
  return useQuery({
    queryKey: queryKeys.wrappedList,
    queryFn: () => apiWrapped.list(),
    enabled: true,
  })
}

export function useWrapped(id: string | null | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.wrapped(id) : ['wrapped', 'none'],
    queryFn: () => apiWrapped.get(id!),
    enabled: Boolean(id),
  })
}

export function useCreateWrapped() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiWrapped.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.wrappedList }),
  })
}

export function useUpdateWrapped(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: any) => apiWrapped.update(id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.wrapped(id) })
      qc.invalidateQueries({ queryKey: queryKeys.wrappedList })
    },
  })
}

export function useDeleteWrapped() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiWrapped.remove,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.wrappedList })
    },
  })
}

// ─── Slides ──────────────────────────────────────────────────────────────

export function useSlides(wrappedId: string | null | undefined) {
  return useQuery({
    queryKey: wrappedId ? queryKeys.slides(wrappedId) : ['wrapped', 'none', 'slides'],
    queryFn: () => apiSlides.list(wrappedId!),
    enabled: Boolean(wrappedId),
  })
}

export function useCreateSlide(wrappedId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: any) => apiSlides.create(wrappedId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.slides(wrappedId) }),
  })
}

export function useUpdateSlide(wrappedId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ slideId, input }: { slideId: string; input: any }) =>
      apiSlides.update(slideId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.slides(wrappedId) }),
  })
}

export function useDeleteSlide(wrappedId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: apiSlides.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.slides(wrappedId) }),
  })
}

export function useReorderSlides(wrappedId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (order: string[]) => apiSlides.reorder(wrappedId, order),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.slides(wrappedId) }),
  })
}

// ─── Upload ──────────────────────────────────────────────────────────────

export function useSignUpload() {
  return useMutation({
    mutationFn: apiUpload.sign,
  })
}

// ─── Public ──────────────────────────────────────────────────────────────

export function usePublicWrapped(slug: string) {
  return useQuery({
    queryKey: queryKeys.public(slug),
    queryFn: () => apiPublic.get(slug),
    retry: (failureCount, error) => {
      if (error instanceof ApiClientError && error.status === 404) return false
      return failureCount < 2
    },
  })
}

export function useUnlockPassword(slug: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (password: string) => apiPublic.unlockPassword(slug, password),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.public(slug) }),
  })
}
