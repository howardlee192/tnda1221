import { useState } from 'react'

const photos = {
  2012: { width: 1200, height: 896, alt: '黃昏時分的維園年宵市場', label: '黃昏' },
  2016: { width: 900, height: 506, alt: '白天的維園年宵花市與攤位', label: '日間' },
}

export function ArchivePhoto({ year }: { year: keyof typeof photos }) {
  const [pinned, setPinned] = useState(false)
  const [preview, setPreview] = useState(false)
  const photo = photos[year]
  return (
    <button type="button" className="photo-frame" data-color={pinned || preview}
      aria-pressed={pinned} aria-label={photo.alt + '，固定原色'}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') setPreview(true)
      }}
      onPointerLeave={() => setPreview(false)}
      onClick={() => {
        setPinned(value => !value)
        setPreview(false)
      }}>
      <img src={`${import.meta.env.BASE_URL}archive/victoria-park-${year}.jpg`} width={photo.width} height={photo.height}
        alt={photo.alt} loading="lazy" decoding="async" />
      <span className="photo-label" aria-hidden="true">{photo.label}</span>
      <span className="photo-action" aria-hidden="true">
        {pinned ? '回到單色' : preview ? '點一下保留原色' : '輕觸看原色'}
      </span>
    </button>
  )
}
