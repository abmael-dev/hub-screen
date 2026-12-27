import { useEffect, useRef, type CSSProperties } from 'react'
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

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const controller = new AbortController()
    void renderPdfPage(src, pageIndex, canvas, maxWidth, controller.signal)
    return () => controller.abort()
  }, [src, pageIndex, maxWidth])

  return <canvas ref={ref} className={className} style={style} />
}
