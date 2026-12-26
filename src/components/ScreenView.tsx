import { useEffect, useRef } from 'react'
import type { IdleBackground, MediaItem, RundownItem, ScreenConfig, ScreenLive } from '@/shared/types'
import { PdfSlide } from './PdfSlide'
import { useNow } from './ui'

export interface StageContext {
  screens: ScreenConfig[]
  liveMap: Record<string, ScreenLive>
  controlledScreenId: string
  rundown: RundownItem[]
  cursor: number
  projectName: string
}

interface Props {
  screen: ScreenConfig
  live?: ScreenLive
  library: MediaItem[]
  globalBlackout: boolean
  /** preview = miniatura na tela de controle (sem áudio) */
  preview?: boolean
  /** contexto extra para telas com papel "Retorno (palco)" */
  stageContext?: StageContext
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

function mediaStyle(live: ScreenLive): React.CSSProperties | undefined {
  const isCover = live.fit === 'cover'
  const zoom = isCover ? Math.max(1, live.zoom ?? 1) : (live.zoom ?? 1)
  const panX = live.panX ?? 0
  const panY = live.panY ?? 0
  if (isCover) {
    const objPos = `${50 + panX}% ${50 - panY}%`
    if (zoom <= 1) return panX !== 0 || panY !== 0 ? { objectPosition: objPos } : undefined
    // Limita o deslocamento ao excesso real do zoom para nunca expor o fundo em Preencher
    const maxOffset = ((zoom - 1) / (2 * zoom)) * 100
    const tx = (-panX / 50) * maxOffset
    const ty = (panY / 50) * maxOffset
    return { objectPosition: objPos, transform: `scale(${zoom}) translate(${tx}%, ${ty}%)` }
  }
  if (zoom !== 1 || panX !== 0 || panY !== 0) {
    return { transform: `translate(${panX}%, ${-panY}%) scale(${zoom})` }
  }
  return undefined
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

  const fitCls = live.fit === 'cover' ? 'object-cover bg-black' : 'object-contain bg-transparent'
  const style = mediaStyle(live)

  if (media.src) {
    return (
      <video
        ref={ref}
        src={media.src}
        loop={media.loop}
        onLoadedMetadata={syncVideo}
        style={style}
        className={`anim-media-fade absolute inset-0 h-full w-full transition-[transform,object-position] duration-200 ease-out ${fitCls}`}
      />
    )
  }
  return (
    <div className="anim-media-fade absolute inset-0 grid place-items-center overflow-hidden" style={{ background: media.gradient }}>
      <div className="absolute inset-0 animate-pulse bg-white/10" style={{ animationDuration: live.playing ? '3s' : '0s' }} />
      <span className="relative px-[6cqw] text-center font-semibold text-white drop-shadow" style={{ fontSize: '4cqw' }}>
        ▶ {media.title.replace(/\.\w+$/, '')}
      </span>
    </div>
  )
}

function MediaLayer({ media, live, preview }: { media: MediaItem; live: ScreenLive; preview?: boolean }) {
  const fitCls = live.fit === 'cover' ? 'object-cover bg-black' : 'object-contain bg-transparent'
  const style = mediaStyle(live)

  if (media.kind === 'video') return <VideoLayer media={media} live={live} preview={preview} />

  if (media.kind === 'image') {
    return media.src
      ? (
          <img
            key={media.id}
            src={media.src}
            style={style}
            className={`anim-media-fade absolute inset-0 h-full w-full transition-[transform,object-position] duration-200 ease-out ${fitCls}`}
          />
        )
      : <div key={media.id} className="anim-media-fade absolute inset-0" style={{ background: media.gradient }} />
  }

  if (media.kind === 'slide') {
    if (media.src) {
      return (
        <PdfSlide
          src={media.src}
          pageIndex={live.index}
          maxWidth={preview ? 640 : 1920}
          style={style}
          className={`absolute inset-0 h-full w-full transition-[transform,object-position] duration-200 ease-out ${fitCls}`}
        />
      )
    }
    const page = media.pages?.[live.index]
    return (
      <div
        key={`${media.id}:${live.index}`}
        className="anim-media-fade absolute inset-0 flex flex-col justify-center overflow-hidden px-[8cqw]"
        style={{ background: media.gradient }}
      >
        <h1 className="relative font-bold leading-tight text-white drop-shadow-lg" style={{ fontSize: '6.5cqw' }}>{page?.title}</h1>
        {page?.subtitle && <p className="relative mt-[2cqw] text-white/85 drop-shadow" style={{ fontSize: '2.6cqw' }}>{page.subtitle}</p>}
      </div>
    )
  }

  return (
    <div key={`${media.id}:${live.index}`} className="anim-media-fade absolute inset-0 grid place-items-center bg-black/70 px-[8cqw]">
      <p className="text-center font-semibold leading-snug text-white" style={{ fontSize: '4.2cqw', textShadow: '0 0.3cqw 1cqw #000' }}>
        {media.texts?.[live.index]}
      </p>
    </div>
  )
}

function StageView({
  library,
  globalBlackout,
  black,
  ctx
}: {
  library: MediaItem[]
  globalBlackout: boolean
  black: boolean
  ctx?: StageContext
}) {
  const now = useNow(1000, true)
  const clock = new Date(now).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

  const projScreens = ctx?.screens.filter((s) => s.role === 'projection' && s.enabled) ?? []
  const controlledProj = projScreens.find((s) => s.id === ctx?.controlledScreenId)
  const firstLiveProj = projScreens.find((s) => ctx?.liveMap[s.id]?.mediaId)
  const sourceScreen = controlledProj ?? firstLiveProj ?? projScreens[0]
  const sourceLive = sourceScreen ? ctx?.liveMap[sourceScreen.id] : undefined
  const sourceMedia = sourceLive?.mediaId ? library.find((m) => m.id === sourceLive.mediaId) : undefined

  const totalPages = sourceMedia?.pages?.length ?? sourceMedia?.texts?.length ?? 0
  const hasNextSlide = !!sourceMedia && !!sourceLive && totalPages > 1 && (sourceLive.index + 1 < totalPages || !!sourceMedia.loop)
  const nextSlideIdx = hasNextSlide && sourceLive ? (sourceLive.index + 1) % totalPages : -1

  const nextRundown = ctx && ctx.cursor >= 0 && ctx.cursor + 1 < ctx.rundown.length ? ctx.rundown[ctx.cursor + 1] : undefined
  const nextRundownMedia = nextRundown ? library.find((m) => m.id === nextRundown.mediaId) : undefined

  const isSourceBlack = globalBlackout || !!sourceLive?.blackout

  return (
    <div className="relative flex h-full w-full flex-col bg-[#090b10] text-white" style={{ containerType: 'size' }}>
      {/* Barra superior: relógio + etapa atual + status */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#11141c] px-[3cqw] py-[1.6cqw]">
        <div className="flex min-w-0 items-center gap-[1.6cqw]">
          <span
            className={`inline-flex items-center gap-[0.8cqw] rounded-[0.8cqw] px-[1.4cqw] py-[0.4cqw] font-semibold uppercase tracking-wide ${
              isSourceBlack ? 'bg-danger/90 text-white' : sourceMedia ? 'bg-live text-[#06240f]' : 'bg-white/10 text-white/75'
            }`}
            style={{ fontSize: '1.6cqw' }}
          >
            {isSourceBlack ? 'Tela preta' : sourceMedia ? 'No ar' : 'Aguardando'}
          </span>
          <span className="truncate font-semibold text-white/90" style={{ fontSize: '2.1cqw' }}>
            {sourceScreen?.name ?? 'Palco'}
            {ctx?.projectName ? ` · ${ctx.projectName}` : ''}
          </span>
        </div>
        <div className="shrink-0 font-mono font-bold tabular-nums tracking-wider text-white" style={{ fontSize: '2.8cqw' }}>
          {clock}
        </div>
      </div>

      {/* Área principal: Atual (esquerda) + Próximo (direita) */}
      <div className="grid min-h-0 flex-1 grid-cols-[1.55fr_1fr] gap-[2.4cqw] p-[2.6cqw]">
        {/* Slide / mídia atual */}
        <div className="flex min-h-0 flex-col gap-[1.2cqw]">
          <div className="flex items-center justify-between text-white/60" style={{ fontSize: '1.7cqw' }}>
            <span className="font-semibold uppercase tracking-wider">No ar agora</span>
            {totalPages > 1 && sourceLive && (
              <span className="rounded bg-white/10 px-[1.1cqw] py-[0.2cqw] font-semibold tabular-nums text-white">
                Slide {sourceLive.index + 1} / {totalPages}
              </span>
            )}
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-[1.2cqw] border border-white/15 bg-black">
            {sourceScreen && <IdleLayer bg={sourceScreen.background} />}
            {sourceMedia && sourceLive && <MediaLayer media={sourceMedia} live={sourceLive} preview />}
            <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 ${isSourceBlack ? 'opacity-100' : 'opacity-0'}`} />
          </div>
          <div className="truncate text-white/75" style={{ fontSize: '1.8cqw' }}>
            {sourceMedia ? sourceMedia.title : 'Fundo de espera'}
          </div>
        </div>

        {/* Próximo slide / próxima etapa */}
        <div className="flex min-h-0 flex-col gap-[1.2cqw]">
          <div className="flex items-center justify-between text-white/60" style={{ fontSize: '1.7cqw' }}>
            <span className="font-semibold uppercase tracking-wider">A seguir</span>
            {hasNextSlide && (
              <span className="tabular-nums text-white/75">Slide {nextSlideIdx + 1} / {totalPages}</span>
            )}
          </div>
          <div className="relative min-h-0 flex-1 overflow-hidden rounded-[1.2cqw] border border-white/10 bg-[#12151f]">
            {hasNextSlide && sourceMedia && sourceLive ? (
              <MediaLayer media={sourceMedia} live={{ ...sourceLive, index: nextSlideIdx, playing: false }} preview />
            ) : nextRundownMedia ? (
              <MediaLayer
                media={nextRundownMedia}
                live={{ mediaId: nextRundownMedia.id, index: 0, blackout: false, playing: false, startedAt: 0, pausedAt: 0, audio: false }}
                preview
              />
            ) : (
              <div className="grid h-full w-full place-items-center px-[4cqw] text-center text-white/40" style={{ fontSize: '2cqw' }}>
                {totalPages > 1 ? 'Último slide da apresentação' : 'Sem próximo item no roteiro'}
              </div>
            )}
          </div>
          <div className="truncate text-white/65" style={{ fontSize: '1.8cqw' }}>
            {hasNextSlide
              ? `${sourceMedia?.title ?? ''} (pág. ${nextSlideIdx + 1})`
              : nextRundown
                ? `Roteiro: ${nextRundown.label}`
                : '—'}
          </div>
        </div>
      </div>

      {/* Blackout próprio da tela de retorno */}
      <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 ease-out ${black ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}

export function ScreenView({ screen, live, library, globalBlackout, preview, stageContext }: Props) {
  const black = globalBlackout || !!live?.blackout
  if (screen.role === 'stage') {
    return <StageView library={library} globalBlackout={globalBlackout} black={black} ctx={stageContext} />
  }
  const media = live?.mediaId ? library.find((m) => m.id === live.mediaId) : undefined
  return (
    <div className="relative h-full w-full overflow-hidden bg-black" style={{ containerType: 'size' }}>
      <IdleLayer bg={screen.background} />
      {media && live && <MediaLayer media={media} live={live} preview={preview} />}
      <div className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-300 ease-out ${black ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
