import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { renderPdfPage } from './pdf'

interface Props {
  src: string
  pageIndex: number
  maxWidth: number
  className?: string
  style?: CSSProperties
}

export function PdfSlide({ src, pageIndex, maxWidth, className = '', style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const controller = new AbortController()
    setFading(true)
    void renderPdfPage(src, pageIndex, canvas, maxWidth, controller.signal).then(() => {
      if (!controller.signal.aborted) setFading(false)
    })
    return () => controller.abort()
  }, [src, pageIndex, maxWidth])

  return (
    <canvas
      ref={ref}
      className={`transition-opacity duration-200 ease-out ${fading ? 'opacity-85' : 'opacity-100'} ${className}`}
      style={style}
    />
  )
}
