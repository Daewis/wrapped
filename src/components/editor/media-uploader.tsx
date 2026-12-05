'use client'

/**
 * MediaUploader — Cloudinary signed direct uploader with progress.
 *
 * Flow:
 *  1. User picks a file (click or drag-drop).
 *  2. Validate MIME against the per-type allowlist + size against MAX_UPLOAD_BYTES.
 *  3. Ask /api/upload/sign for a signed payload (503 when Cloudinary is not
 *     configured → toast a clear actionable error).
 *  4. POST the file directly to Cloudinary via XMLHttpRequest (so we get
 *     upload.progress events). Update a 0–100 progress state.
 *  5. On success, parse the JSON response and call onUploaded with the media
 *     descriptor. On error, toast + show a Retry button.
 *
 * `multiple` keeps the uploader ready for another file after a successful
 * upload; otherwise it shows a green "Uploaded" state.
 */

import * as React from 'react'
import { Image as ImageIcon, Mic, Upload, Video, X } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useSignUpload } from '@/hooks/use-wrapped'
import { ApiClientError } from '@/lib/api-client'
import { copy } from '@/lib/copy'
import { MAX_UPLOAD_BYTES } from '@/lib/validators/wrapped'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

export type UploadedMedia = {
  publicId: string
  url: string
  type: 'image' | 'video' | 'audio'
  width?: number
  height?: number
  altText?: string
}

export type MediaUploaderProps = {
  wrappedId: string
  type: 'image' | 'video' | 'audio'
  onUploaded: (media: UploadedMedia) => void
  multiple?: boolean
  label?: string
  className?: string
}

const ALLOWED_MIME: Record<'image' | 'video' | 'audio', string[]> = {
  image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
  video: ['video/mp4', 'video/webm', 'video/quicktime'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/ogg'],
}

const ACCEPT_STRING: Record<'image' | 'video' | 'audio', string> = {
  image: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  video: 'video/mp4,video/webm,video/quicktime',
  audio: 'audio/mpeg,audio/mp3,audio/wav,audio/m4a,audio/ogg',
}

function TypeIcon({
  type,
  className,
}: {
  type: 'image' | 'video' | 'audio'
  className?: string
}) {
  if (type === 'image') return <ImageIcon className={className} />
  if (type === 'video') return <Video className={className} />
  return <Mic className={className} />
}

function humanSize(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${Math.round(mb)} MB`
  return `${Math.round(bytes / 1024)} KB`
}

type Phase = 'idle' | 'uploading' | 'done' | 'error'

type SignedPayload = {
  signature: string
  timestamp: number
  apiKey: string
  cloudName: string
  folder: string
  publicId: string
  uploadUrl: string
}

type CloudinaryResponse = {
  public_id: string
  secure_url: string
  width?: number
  height?: number
}

export function MediaUploader({
  wrappedId,
  type,
  onUploaded,
  multiple = false,
  label,
  className,
}: MediaUploaderProps) {
  const { toast } = useToast()
  const signUpload = useSignUpload()

  const inputRef = React.useRef<HTMLInputElement>(null)
  const xhrRef = React.useRef<XMLHttpRequest | null>(null)
  const lastFileRef = React.useRef<File | null>(null)

  const [phase, setPhase] = React.useState<Phase>('idle')
  const [progress, setProgress] = React.useState(0)
  const [dragOver, setDragOver] = React.useState(false)
  const [fileName, setFileName] = React.useState<string | null>(null)

  // Clean up any in-flight XHR on unmount.
  React.useEffect(() => {
    return () => {
      if (xhrRef.current) {
        xhrRef.current.abort()
        xhrRef.current = null
      }
    }
  }, [])

  const doUpload = React.useCallback(
    async (file: File) => {
      lastFileRef.current = file
      setFileName(file.name)

      // 1. MIME allowlist
      if (!ALLOWED_MIME[type].includes(file.type)) {
        toast({
          variant: 'destructive',
          title: copy.upload.failed,
          description: copy.upload.wrongType,
        })
        setPhase('error')
        return
      }

      // 2. Size cap
      const max = MAX_UPLOAD_BYTES[type]
      if (file.size > max) {
        toast({
          variant: 'destructive',
          title: copy.upload.failed,
          description: copy.upload.tooLarge.replace('{size}', humanSize(max)),
        })
        setPhase('error')
        return
      }

      setPhase('uploading')
      setProgress(0)

      // 3. Sign
      let signed: SignedPayload
      try {
        const res = await signUpload.mutateAsync({
          folder: `wrapped/${wrappedId}`,
          type,
          sizeBytes: file.size,
        })
        signed = res.signed as SignedPayload
      } catch (err) {
        const isDisabled =
          err instanceof ApiClientError && err.status === 503
        toast({
          variant: 'destructive',
          title: copy.upload.failed,
          description: isDisabled
            ? 'Uploads are disabled — Cloudinary is not configured. Add CLOUDINARY_* to .env.'
            : err instanceof ApiClientError
              ? err.message
              : copy.upload.failed,
        })
        setPhase('error')
        return
      }

      // 4. Upload via XHR so we can track progress. Errors reject (so the
      // catch can toast); user-cancel aborts also reject with 'Aborted' which
      // the catch treats as a silent no-op (cancel() already reset the UI).
      const response = await new Promise<CloudinaryResponse>(
        (resolve, reject) => {
          const xhr = new XMLHttpRequest()
          xhrRef.current = xhr
          xhr.open('POST', signed.uploadUrl)
          xhr.responseType = 'json'

          xhr.upload.onprogress = (e) => {
            if (!e.lengthComputable) return
            const pct = Math.round((e.loaded / e.total) * 100)
            setProgress(pct)
          }

          xhr.onload = () => {
            xhrRef.current = null
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(xhr.response as CloudinaryResponse)
            } else {
              reject(new Error(`HTTP ${xhr.status}`))
            }
          }
          xhr.onerror = () => {
            xhrRef.current = null
            reject(new Error('Network error'))
          }
          xhr.onabort = () => {
            xhrRef.current = null
            reject(new Error('Aborted'))
          }

          const fd = new FormData()
          fd.append('file', file)
          fd.append('signature', signed.signature)
          fd.append('timestamp', String(signed.timestamp))
          fd.append('api_key', signed.apiKey)
          fd.append('folder', signed.folder)
          fd.append('public_id', signed.publicId)
          fd.append('resource_type', type)
          xhr.send(fd)
        },
      ).catch((err: Error) => {
        if (err.message === 'Aborted') {
          // User cancelled — cancel() already reset phase to 'idle'.
          return null
        }
        toast({
          variant: 'destructive',
          title: copy.upload.failed,
          description: err.message,
        })
        setPhase('error')
        return null
      })

      if (!response) return // aborted or errored

      // 5. Notify parent.
      onUploaded({
        publicId: response.public_id,
        url: response.secure_url,
        type,
        width: typeof response.width === 'number' ? response.width : undefined,
        height: typeof response.height === 'number' ? response.height : undefined,
      })

      setProgress(100)
      setPhase('done')
      toast({ title: copy.upload.success })

      if (multiple) {
        // Reset shortly after so the user can upload another file.
        setTimeout(() => {
          setPhase('idle')
          setProgress(0)
          setFileName(null)
        }, 1200)
      }
    },
    [onUploaded, multiple, signUpload, toast, type, wrappedId],
  )

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void doUpload(file)
    // Reset the input so picking the same file twice re-triggers.
    e.target.value = ''
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void doUpload(file)
  }

  const cancel = () => {
    if (xhrRef.current) {
      xhrRef.current.abort()
      xhrRef.current = null
    }
    setPhase('idle')
    setProgress(0)
    setFileName(null)
  }

  const retry = () => {
    if (lastFileRef.current) void doUpload(lastFileRef.current)
  }

  const buttonLabel = label ?? copy.upload.button

  return (
    <div className={cn('w-full', className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_STRING[type]}
        onChange={onPick}
        className="sr-only"
        aria-label={buttonLabel}
      />

      {phase === 'uploading' ? (
        <div
          className="rounded-xl border border-border bg-surface/60 p-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <Upload className="h-4 w-4 shrink-0 text-brand" />
              <span className="truncate text-muted-foreground">{fileName}</span>
            </div>
            <button
              type="button"
              onClick={cancel}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-foreground"
              aria-label="Cancel upload"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <Progress value={progress} className="mt-3 h-2" />
          <p className="mt-2 text-xs text-muted-foreground">
            {copy.upload.uploading.replace('{percent}', String(progress))}
          </p>
        </div>
      ) : phase === 'done' && !multiple ? (
        <div
          className="flex items-center gap-2 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success"
          role="status"
        >
          <span
            aria-hidden
            className="inline-block h-2 w-2 rounded-full bg-success"
          />
          {copy.upload.success}
        </div>
      ) : phase === 'error' ? (
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-4">
          <div className="flex items-start gap-2 text-sm text-danger">
            <TypeIcon type={type} className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{copy.upload.failed}</span>
          </div>
          <div className="mt-3 flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={retry}>
              {copy.upload.retry}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setPhase('idle')
                setFileName(null)
              }}
            >
              {copy.upload.button}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          className={cn(
            'flex min-h-[88px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            dragOver
              ? 'border-brand bg-brand/5 text-foreground'
              : 'border-border bg-surface/40 text-muted-foreground hover:border-brand/60 hover:bg-surface/60 hover:text-foreground',
          )}
          aria-label={buttonLabel}
        >
          <TypeIcon type={type} className="h-6 w-6 text-brand" />
          <span className="text-sm font-medium">
            {dragOver ? copy.upload.dragging : buttonLabel}
          </span>
          {fileName && multiple ? (
            <span className="text-xs text-muted-foreground">
              {copy.upload.success}: {fileName}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {humanSize(MAX_UPLOAD_BYTES[type])} max
            </span>
          )}
        </button>
      )}
    </div>
  )
}
