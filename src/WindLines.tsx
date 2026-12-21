import { useEffect, useRef } from 'react'

export function WindLines({ still }: { still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const surface = canvas.current
    const pen = surface?.getContext('2d')
    if (!surface || !pen) return

    let frame = 0
    let visible = false
    let width = 0
    let height = 0
    const draw = (time: number) => {
      pen.clearRect(0, 0, width, height)
      for (let line = 0; line < 7; line++) {
        const phase = line * .72 + time * .00021
        pen.beginPath()
        for (let x = 0; x <= width + 4; x += 4) {
          const ratio = x / width
          const arc = Math.sin(ratio * 6.8 + phase) * (.085 + line * .009)
          const slope = .31 + ratio * .33 + line * .011
          pen.lineTo(x, height * (slope + arc))
        }
        pen.strokeStyle = line % 3 === 0 ? '#fff4cc65' : '#fff4cc38'
        pen.lineWidth = .75
        pen.stroke()
      }
      if (visible && !still) frame = requestAnimationFrame(draw)
    }
    const resize = new ResizeObserver(() => {
      const density = Math.min(devicePixelRatio, 2)
      width = surface.clientWidth
      height = surface.clientHeight
      surface.width = Math.round(width * density)
      surface.height = Math.round(height * density)
      pen.setTransform(density, 0, 0, density, 0, 0)
      cancelAnimationFrame(frame)
      draw(still ? 0 : performance.now())
    })
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (visible) draw(still ? 0 : performance.now())
    })
    resize.observe(surface)
    observer.observe(surface)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      observer.disconnect()
    }
  }, [still])
  return <canvas className="wind-lines" ref={canvas} aria-hidden="true" />
}
