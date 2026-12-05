'use client'

/**
 * SlideEditor — the right-pane form for editing the selected slide.
 *
 * Switches on `slide.type` to render the matching per-type form. Every field
 * change calls `onChange({ content })` (or `{ media }`, `{ musicUrl }`,
 * `{ durationMs }`) so the parent can debounce + autosave.
 *
 * The editor is mounted with `key={slide.id}` by the page, so local state is
 * fresh per slide and we never have to re-sync from a refetched slide prop
 * (which would clobber in-progress typing).
 *
 * Per-type forms live below as subcomponents for cohesion. They each take the
 * slice of state they edit plus an `emit` callback.
 */

import * as React from 'react'
import { Check, Clock, Loader2, Music, Plus, Trash2, AlertCircle, Mic, Sparkles } from 'lucide-react'
import { copy } from '@/lib/copy'
import { cn } from '@/lib/utils'
import type { SlideDTO } from '@/lib/dto'
import type { SlideType } from '@/lib/validators/slides'
import { slideTypeLabels, type SlideMedia } from '@/components/slides'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MediaUploader, type UploadedMedia } from './media-uploader'
import { SpotifyPicker, type SpotifyTrack } from './spotify-picker'
import { useToast } from '@/hooks/use-toast'

export type SlideEditorChange = {
  content?: unknown
  media?: unknown[]
  musicUrl?: string
  durationMs?: number
}

export type SlideEditorProps = {
  slide: SlideDTO
  wrappedId: string
  onChange: (input: SlideEditorChange) => void
  saving: 'idle' | 'saving' | 'saved' | 'error'
}

// ─── Save status indicator ────────────────────────────────────────────────

function SaveStatus({ saving }: { saving: SlideEditorProps['saving'] }) {
  if (saving === 'saving') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-warning">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        {copy.editor.saving}
      </span>
    )
  }
  if (saving === 'error') {
    return (
      <span className="inline-flex items-center gap-2 text-xs font-medium text-danger">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden />
        {copy.editor.saveFailed}
      </span>
    )
  }
  // idle | saved — both render the "Saved" state.
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium text-success">
      <Check className="h-3.5 w-3.5" aria-hidden />
      {copy.editor.saved}
    </span>
  )
}

// ─── Common fields (music URL + duration) ─────────────────────────────────

function CommonFields({
  musicUrl,
  durationMs,
  onMusicChange,
  onDurationChange,
}: {
  musicUrl: string
  durationMs: number
  onMusicChange: (v: string) => void
  onDurationChange: (ms: number | null) => void
}) {
  return (
    <div className="grid gap-4 rounded-xl border border-border bg-surface/40 p-4 sm:grid-cols-2">
      <div className="grid gap-2">
        <Label htmlFor="slide-music" className="gap-1.5">
          <Music className="h-3.5 w-3.5" aria-hidden />
          {copy.editor.fields.music}
        </Label>
        <Input
          id="slide-music"
          type="url"
          inputMode="url"
          placeholder="https://open.spotify.com/track/…"
          value={musicUrl}
          onChange={(e) => onMusicChange(e.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="slide-duration" className="gap-1.5">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          {copy.editor.fields.duration}
        </Label>
        <Input
          id="slide-duration"
          type="number"
          min={1}
          max={60}
          step={1}
          placeholder="6"
          value={durationMs ? durationMs / 1000 : ''}
          onChange={(e) => {
            const sec = e.target.value ? Number(e.target.value) : 0
            onDurationChange(sec > 0 ? Math.min(60, Math.max(1, sec)) * 1000 : null)
          }}
        />
      </div>
    </div>
  )
}

// ─── Per-type forms ───────────────────────────────────────────────────────

type FormProps = {
  content: any
  media: SlideMedia[]
  wrappedId: string
  slideId: string
  emitContent: (next: any) => void
  emitMedia: (next: SlideMedia[]) => void
}

function IntroForm({ content, media, wrappedId, emitContent, emitMedia }: FormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="intro-title">{copy.editor.fields.title}</Label>
        <Input
          id="intro-title"
          value={content.title ?? ''}
          maxLength={120}
          onChange={(e) => emitContent({ ...content, title: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="intro-recipient">{copy.editor.fields.recipient}</Label>
        <Input
          id="intro-recipient"
          value={content.recipient ?? ''}
          maxLength={120}
          placeholder="Sam"
          onChange={(e) => emitContent({ ...content, recipient: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="intro-subtitle">Subtitle</Label>
        <Input
          id="intro-subtitle"
          value={content.subtitle ?? ''}
          maxLength={200}
          placeholder="A few words to set the tone."
          onChange={(e) => emitContent({ ...content, subtitle: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label>{copy.editor.fields.coverImage}</Label>
        {media[0] ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface/40 p-3">
            <img
              src={media[0].url}
              alt={media[0].altText ?? 'Cover'}
              className="h-16 w-16 rounded-md object-cover"
            />
            <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
              {media[0].publicId}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => emitMedia([])}
            >
              {copy.upload.remove}
            </Button>
          </div>
        ) : (
          <MediaUploader
            wrappedId={wrappedId}
            type="image"
            onUploaded={(m) => emitMedia([m])}
          />
        )}
      </div>
    </div>
  )
}

function PhotoCollageForm({
  content,
  media,
  wrappedId,
  emitContent,
  emitMedia,
}: FormProps) {
  const captions: string[] = Array.isArray(content.captions) ? content.captions : []
  const layout: 'grid' | 'stacked' | 'single' = content.layout ?? 'grid'

  const onUploaded = (m: UploadedMedia) => {
    const nextMedia = [...media, m]
    const nextCaptions = [...captions, '']
    emitMedia(nextMedia)
    emitContent({ ...content, captions: nextCaptions })
  }

  const setCaption = (i: number, v: string) => {
    const next = [...captions]
    next[i] = v
    emitContent({ ...content, captions: next })
  }

  const removeImage = (i: number) => {
    const nextMedia = media.filter((_, idx) => idx !== i)
    const nextCaptions = captions.filter((_, idx) => idx !== i)
    emitMedia(nextMedia)
    emitContent({ ...content, captions: nextCaptions })
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label>Layout</Label>
        <Select
          value={layout}
          onValueChange={(v) =>
            emitContent({ ...content, layout: v as 'grid' | 'stacked' | 'single' })
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="grid">Grid</SelectItem>
            <SelectItem value="stacked">Stacked</SelectItem>
            <SelectItem value="single">Single</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label>Photos</Label>
        <MediaUploader
          wrappedId={wrappedId}
          type="image"
          multiple
          onUploaded={onUploaded}
        />
      </div>

      {media.length > 0 ? (
        <ul className="grid gap-3">
          {media.map((m, i) => (
            <li
              key={m.publicId}
              className="flex flex-col gap-2 rounded-xl border border-border bg-surface/40 p-3 sm:flex-row sm:items-start"
            >
              <img
                src={m.url}
                alt={m.altText ?? `Photo ${i + 1}`}
                className="h-16 w-16 shrink-0 rounded-md object-cover"
              />
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Label htmlFor={`caption-${i}`} className="text-xs text-muted-foreground">
                  {copy.editor.fields.caption} {i + 1}
                </Label>
                <Textarea
                  id={`caption-${i}`}
                  rows={2}
                  maxLength={200}
                  value={captions[i] ?? ''}
                  placeholder="A line about this photo."
                  onChange={(e) => setCaption(i, e.target.value)}
                />
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={copy.upload.remove}
                onClick={() => removeImage(i)}
                className="shrink-0 self-start"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function VideoForm({ content, media, wrappedId, emitContent, emitMedia }: FormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="video-caption">{copy.editor.fields.caption}</Label>
        <Textarea
          id="video-caption"
          rows={2}
          maxLength={280}
          value={content.caption ?? ''}
          onChange={(e) => emitContent({ ...content, caption: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label>Video</Label>
        {media[0] ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface/40 p-3">
            <video
              src={media[0].url}
              className="h-16 w-16 rounded-md bg-black object-cover"
              muted
            />
            <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
              {media[0].publicId}
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => emitMedia([])}
            >
              {copy.upload.remove}
            </Button>
          </div>
        ) : (
          <MediaUploader
            wrappedId={wrappedId}
            type="video"
            onUploaded={(m) => emitMedia([m])}
          />
        )}
      </div>
    </div>
  )
}

function VoiceNoteForm({
  content,
  media,
  wrappedId,
  slideId,
  emitContent,
  emitMedia,
}: FormProps) {
  const [transcribing, setTranscribing] = React.useState(false)
  const { toast } = useToast()

  const transcribe = async () => {
    if (!media[0]) {
      toast({
        variant: 'destructive',
        title: 'No audio',
        description: 'Upload a voice note first.',
      })
      return
    }
    setTranscribing(true)
    try {
      const res = await fetch(`/api/slides/${slideId}/transcribe`, {
        method: 'POST',
        credentials: 'same-origin',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error?.message ?? 'Transcription failed')
      }
      emitContent({ ...content, transcript: data.transcript })
      toast({ title: 'Transcribed', description: 'Edit the transcript if needed.' })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Could not transcribe',
        description: err instanceof Error ? err.message : copy.errors.generic,
      })
    } finally {
      setTranscribing(false)
    }
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="voice-caption">{copy.editor.fields.caption}</Label>
        <Textarea
          id="voice-caption"
          rows={2}
          maxLength={280}
          value={content.caption ?? ''}
          onChange={(e) => emitContent({ ...content, caption: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="voice-transcript">Transcript</Label>
          {media[0] ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={transcribe}
              disabled={transcribing}
              className="h-7 text-xs"
            >
              {transcribing ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Transcribing…
                </>
              ) : (
                <>
                  <Mic className="h-3 w-3" />
                  Auto-transcribe
                </>
              )}
            </Button>
          ) : null}
        </div>
        <Textarea
          id="voice-transcript"
          rows={6}
          maxLength={2000}
          value={content.transcript ?? ''}
          placeholder="What you said, written out — or click Auto-transcribe after uploading."
          onChange={(e) => emitContent({ ...content, transcript: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label>Audio</Label>
        {media[0] ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface/40 p-3">
            <audio src={media[0].url} className="h-8 w-full flex-1" controls />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => emitMedia([])}
            >
              {copy.upload.remove}
            </Button>
          </div>
        ) : (
          <MediaUploader
            wrappedId={wrappedId}
            type="audio"
            onUploaded={(m) => emitMedia([m])}
          />
        )}
      </div>
    </div>
  )
}

function StatsForm({ content, emitContent }: FormProps) {
  const stats: { label: string; value: string }[] = Array.isArray(content.stats)
    ? content.stats
    : []

  const update = (i: number, patch: Partial<{ label: string; value: string }>) => {
    const next = stats.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
    emitContent({ ...content, stats: next })
  }
  const add = () => {
    if (stats.length >= 8) return
    emitContent({ ...content, stats: [...stats, { label: '', value: '' }] })
  }
  const remove = (i: number) => {
    emitContent({ ...content, stats: stats.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <Label>{copy.editor.fields.items}</Label>
        <span className="text-xs text-muted-foreground">{stats.length}/8</span>
      </div>
      <ul className="grid gap-2">
        {stats.map((s, i) => (
          <li
            key={i}
            className="flex items-center gap-2 rounded-xl border border-border bg-surface/40 p-2"
          >
            <Input
              aria-label={`Stat ${i + 1} value`}
              className="w-24 shrink-0 text-center font-display text-lg font-semibold"
              value={s.value}
              maxLength={20}
              placeholder="5"
              onChange={(e) => update(i, { value: e.target.value })}
            />
            <Input
              aria-label={`Stat ${i + 1} label`}
              className="min-w-0 flex-1"
              value={s.label}
              maxLength={60}
              placeholder="Trips taken"
              onChange={(e) => update(i, { label: e.target.value })}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Remove stat"
              onClick={() => remove(i)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={add}
        disabled={stats.length >= 8}
        className="w-fit"
      >
        <Plus className="h-4 w-4" />
        Add stat
      </Button>
    </div>
  )
}

function TopSongsForm({ content, emitContent }: FormProps) {
  const songs: { title: string; artist: string; embedUrl: string }[] =
    Array.isArray(content.songs) ? content.songs : []
  const [spotifyOpen, setSpotifyOpen] = React.useState(false)

  const update = (
    i: number,
    patch: Partial<{ title: string; artist: string; embedUrl: string }>,
  ) => {
    const next = songs.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
    emitContent({ ...content, songs: next })
  }
  const add = () => {
    if (songs.length >= 10) return
    emitContent({
      ...content,
      songs: [...songs, { title: '', artist: '', embedUrl: '' }],
    })
  }
  const remove = (i: number) => {
    emitContent({ ...content, songs: songs.filter((_, idx) => idx !== i) })
  }

  const addSpotifyTracks = (tracks: SpotifyTrack[]) => {
    const room = 10 - songs.length
    const toAdd = tracks.slice(0, room).map((t) => ({
      title: t.title,
      artist: t.artist,
      embedUrl: t.embedUrl,
    }))
    emitContent({ ...content, songs: [...songs, ...toAdd] })
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <Label>{copy.editor.fields.items}</Label>
        <span className="text-xs text-muted-foreground">{songs.length}/10</span>
      </div>

      {/* Pull from Spotify button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setSpotifyOpen(true)}
        disabled={songs.length >= 10}
        className="w-fit"
      >
        <Sparkles className="h-4 w-4 text-success" />
        Pull from Spotify
      </Button>
      <SpotifyPicker
        open={spotifyOpen}
        onClose={() => setSpotifyOpen(false)}
        onAdd={addSpotifyTracks}
      />

      <ul className="grid gap-2">
        {songs.map((s, i) => (
          <li
            key={i}
            className="grid gap-2 rounded-xl border border-border bg-surface/40 p-3"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-xs font-semibold text-brand">
                {i + 1}
              </span>
              <Input
                aria-label={`Song ${i + 1} title`}
                className="min-w-0 flex-1"
                value={s.title}
                maxLength={120}
                placeholder="Song title"
                onChange={(e) => update(i, { title: e.target.value })}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Remove song"
                onClick={() => remove(i)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Input
              aria-label={`Song ${i + 1} artist`}
              value={s.artist}
              maxLength={120}
              placeholder="Artist"
              onChange={(e) => update(i, { artist: e.target.value })}
            />
            <Input
              aria-label={`Song ${i + 1} embed URL`}
              type="url"
              value={s.embedUrl}
              placeholder="Spotify / YouTube embed URL (optional)"
              onChange={(e) => update(i, { embedUrl: e.target.value })}
            />
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={add}
        disabled={songs.length >= 10}
        className="w-fit"
      >
        <Plus className="h-4 w-4" />
        Add song
      </Button>
    </div>
  )
}

function LetterForm({ content, emitContent }: FormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="letter-body">{copy.editor.fields.letter}</Label>
        <Textarea
          id="letter-body"
          rows={8}
          maxLength={4000}
          value={content.body ?? ''}
          placeholder="Dear…"
          onChange={(e) => emitContent({ ...content, body: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="letter-signoff">Signoff</Label>
        <Input
          id="letter-signoff"
          value={content.signoff ?? ''}
          maxLength={120}
          placeholder="Love,"
          onChange={(e) => emitContent({ ...content, signoff: e.target.value })}
        />
      </div>
    </div>
  )
}

function QuoteForm({ content, emitContent }: FormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="quote-text">{copy.editor.fields.quote}</Label>
        <Textarea
          id="quote-text"
          rows={4}
          maxLength={400}
          value={content.text ?? ''}
          placeholder="Something worth remembering."
          onChange={(e) => emitContent({ ...content, text: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="quote-author">{copy.editor.fields.author}</Label>
        <Input
          id="quote-author"
          value={content.author ?? ''}
          maxLength={120}
          onChange={(e) => emitContent({ ...content, author: e.target.value })}
        />
      </div>
    </div>
  )
}

function TimelineForm({ content, emitContent }: FormProps) {
  const items: { date: string; title: string; note: string }[] = Array.isArray(
    content.items,
  )
    ? content.items
    : []

  const update = (
    i: number,
    patch: Partial<{ date: string; title: string; note: string }>,
  ) => {
    const next = items.map((s, idx) => (idx === i ? { ...s, ...patch } : s))
    emitContent({ ...content, items: next })
  }
  const add = () => {
    if (items.length >= 12) return
    emitContent({
      ...content,
      items: [...items, { date: '', title: '', note: '' }],
    })
  }
  const remove = (i: number) => {
    emitContent({ ...content, items: items.filter((_, idx) => idx !== i) })
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between">
        <Label>Milestones</Label>
        <span className="text-xs text-muted-foreground">{items.length}/12</span>
      </div>
      <ul className="grid gap-2">
        {items.map((it, i) => (
          <li
            key={i}
            className="grid gap-2 rounded-xl border border-border bg-surface/40 p-3"
          >
            <div className="flex items-center gap-2">
              <Input
                aria-label={`Milestone ${i + 1} date`}
                className="w-28 shrink-0"
                value={it.date}
                maxLength={40}
                placeholder="March"
                onChange={(e) => update(i, { date: e.target.value })}
              />
              <Input
                aria-label={`Milestone ${i + 1} title`}
                className="min-w-0 flex-1"
                value={it.title}
                maxLength={120}
                placeholder="What happened"
                onChange={(e) => update(i, { title: e.target.value })}
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Remove milestone"
                onClick={() => remove(i)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              aria-label={`Milestone ${i + 1} note`}
              rows={1}
              maxLength={280}
              value={it.note}
              placeholder="A line about it (optional)"
              onChange={(e) => update(i, { note: e.target.value })}
            />
          </li>
        ))}
      </ul>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={add}
        disabled={items.length >= 12}
        className="w-fit"
      >
        <Plus className="h-4 w-4" />
        Add milestone
      </Button>
    </div>
  )
}

function OutroForm({ content, emitContent }: FormProps) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="outro-title">{copy.editor.fields.title}</Label>
        <Input
          id="outro-title"
          value={content.title ?? ''}
          maxLength={120}
          onChange={(e) => emitContent({ ...content, title: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="outro-message">Message</Label>
        <Textarea
          id="outro-message"
          rows={3}
          maxLength={600}
          value={content.message ?? ''}
          onChange={(e) => emitContent({ ...content, message: e.target.value })}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="outro-cta">Call to action</Label>
        <Input
          id="outro-cta"
          value={content.cta ?? ''}
          maxLength={60}
          onChange={(e) => emitContent({ ...content, cta: e.target.value })}
        />
      </div>
    </div>
  )
}

const FORM_BY_TYPE: Record<
  SlideType,
  React.ComponentType<FormProps>
> = {
  intro: IntroForm,
  photoCollage: PhotoCollageForm,
  video: VideoForm,
  voiceNote: VoiceNoteForm,
  stats: StatsForm,
  topSongs: TopSongsForm,
  letter: LetterForm,
  quote: QuoteForm,
  timeline: TimelineForm,
  outro: OutroForm,
}

// ─── Top-level editor ─────────────────────────────────────────────────────

export function SlideEditor({ slide, wrappedId, onChange, saving }: SlideEditorProps) {
  const slideType = slide.type as SlideType
  const label = slideTypeLabels[slideType] ?? slide.type

  // Local state — initialized once per slide (the page remounts via key).
  const [content, setContent] = React.useState<any>(slide.content ?? {})
  const [media, setMedia] = React.useState<SlideMedia[]>(
    (slide.media as SlideMedia[]) ?? [],
  )
  const [musicUrl, setMusicUrl] = React.useState<string>(slide.musicUrl ?? '')
  const [durationMs, setDurationMs] = React.useState<number>(
    slide.durationMs ?? 0,
  )

  const FormComp = FORM_BY_TYPE[slideType] ?? OutroForm

  const emitContent = React.useCallback(
    (next: any) => {
      setContent(next)
      onChange({ content: next })
    },
    [onChange],
  )

  const emitMedia = React.useCallback(
    (next: SlideMedia[]) => {
      setMedia(next)
      onChange({ media: next })
    },
    [onChange],
  )

  const emitMusic = React.useCallback(
    (v: string) => {
      setMusicUrl(v)
      onChange({ musicUrl: v })
    },
    [onChange],
  )

  const emitDuration = React.useCallback(
    (ms: number | null) => {
      setDurationMs(ms ?? 0)
      onChange({ durationMs: ms ?? null })
    },
    [onChange],
  )

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {copy.editor.title}
          </p>
          <h2 className="text-title truncate">{label}</h2>
        </div>
        <SaveStatus saving={saving} />
      </div>

      {/* Scrollable form body */}
      <div className="scroll-thin -mx-1 flex-1 overflow-y-auto px-1 py-4">
        <div className="grid gap-5">
          <FormComp
            content={content}
            media={media}
            wrappedId={wrappedId}
            slideId={slide.id}
            emitContent={emitContent}
            emitMedia={emitMedia}
          />

          <CommonFields
            musicUrl={musicUrl}
            durationMs={durationMs}
            onMusicChange={emitMusic}
            onDurationChange={emitDuration}
          />
        </div>
      </div>
    </div>
  )
}
