import { useEffect, useRef } from 'react'
import type { IdleBackground, MediaItem, ScreenConfig, ScreenLive } from '@/shared/types'
import { PdfSlide } from './PdfSlide'

interface Props {
  screen: ScreenConfig
  live?: ScreenLive
  library: MediaItem[]
  globalBlackout: boolean
  /** preview = miniatura na tela de controle (sem áudio) */
  preview?: boolean
}

function bgStyle(bg: IdleBackground): React.CSSProperties {
  if (bg.type === 'color') return { background: bg.value }
  if (bg.type === 'image') return { background: `center / cover url(${bg.value})` }
  return { background: bg.value }
}

export function IdleLayer({ bg }: { bg: IdleBackground }) {
  if (bg.type === 'logo') {
    return (
      <div className="absolute inset-0 bg-black">
        <img src="./logo.png" alt="Logo" className="h-full w-full object-contain p-[14%]" />
      </div>
    )
  }
  return <div className="absolute inset-0 grid place-items-center" style={bgStyle(bg)} />
}

function VideoLayer({ media, live, preview }: { media: MediaItem; live: ScreenLive; preview?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const syncVideo = () => {
    const v = ref.current
    if (!v) return
    const expected = live.playing ? (Date.now() - live.startedAt) / 1000 : live.pausedAt
    const dur = (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 0) || media.durationSec || 0
    const target = media.loop && dur ? expected % dur : (dur ? Math.min(expected, dur) : expected)
    if (v.readyState >= 1 && Math.abs(v.currentTime - target) > 0.4) v.currentTime = Math.max(0, target)
    const vol = Math.min(1, Math.max(0, live.volume ?? 1))
    v.volume = vol
    v.muted = !!preview || !live.audio || vol === 0
    if (live.playing) v.play().catch(() => { v.muted = true; v.play().catch(() => {}) })
    else v.pause()
  }

  useEffect(syncVideo, [live, media, preview])

  if (media.src) {
    return (
      <video
        ref={ref}
        src={media.src}
        loop={media.loop}
        onLoadedMetadata={syncVideo}
        className="absolute inset-0 h-full w-full bg-black object-contain"
      />
    )
  }
  // vídeo de demonstração (sem arquivo): gradiente animado
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden" style={{ background: media.gradient }}>
      <div className="absolute inset-0 animate-pulse bg-white/10" style={{ animationDuration: live.playing ? '3s' : '0s' }} />
      <span className="relative px-[6cqw] text-center font-semibold text-white drop-shadow" style={{ fontSize: '4cqw' }}>
        ▶ {media.title.replace(/\.\w+$/, '')}
      </span>
    </div>
  )
}

function MediaLayer({ media, live, preview }: { media: MediaItem; live: ScreenLive; preview?: boolean }) {
  if (media.kind === 'video') return <VideoLayer media={media} live={live} preview={preview} />
  if (media.kind === 'image') {
    return media.src
      ? <img src={media.src} className="absolute inset-0 h-full w-full bg-black object-contain" />
      : <div className="absolute inset-0" style={{ background: media.gradient }} />
  }
  if (media.kind === 'slide') {
    if (media.src) {
      return (
        <PdfSlide
          src={media.src}
          pageIndex={live.index}
          maxWidth={preview ? 640 : 1920}
          className="absolute inset-0 h-full w-full bg-black object-contain"
        />
      )
    }
    const page = media.pages?.[live.index]
    return (
      <div className="absolute inset-0 flex flex-col justify-center overflow-hidden px-[8cqw]" style={{ background: media.gradient }}>
        <h1 className="relative font-bold leading-tight text-white drop-shadow-lg" style={{ fontSize: '6.5cqw' }}>{page?.title}</h1>
        {page?.subtitle && <p className="relative mt-[2cqw] text-white/85 drop-shadow" style={{ fontSize: '2.6cqw' }}>{page.subtitle}</p>}
      </div>
    )
  }
  return (
    <div className="absolute inset-0 grid place-items-center bg-black/70 px-[8cqw]">
      <p className="text-center font-semibold leading-snug text-white" style={{ fontSize: '4.2cqw', textShadow: '0 0.3cqw 1cqw #000' }}>
        {media.texts?.[live.index]}
      </p>
    </div>
  )
}

export function ScreenView({ screen, live, library, globalBlackout, preview }: Props) {
  const media = live?.mediaId ? library.find((m) => m.id === live.mediaId) : undefined
  const black = globalBlackout || live?.blackout
  return (
    <div className="relative h-full w-full overflow-hidden bg-black" style={{ containerType: 'size' }}>
      <IdleLayer bg={screen.background} />
      {media && live && <MediaLayer media={media} live={live} preview={preview} />}
      {black && <div className="absolute inset-0 bg-black" />}
    </div>
  )
}
