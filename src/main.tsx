import { lazy, StrictMode, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { StaticPinwheel } from './PinwheelPoster'
import './style.css'

const Pinwheel = lazy(() => import('./Pinwheel'))

const blessings = [
  { title: '心想事成', description: '給正努力走向心願的自己。' },
  { title: '四方貴人', description: '願一路遇見願意相助的人。' },
] as const

type Blessing = typeof blessings[number]['title']
gsap.registerPlugin(ScrollTrigger)

function useReducedMotion() {
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = () => setReducedMotion(media.matches)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])
  return reducedMotion
}

function App() {
  const [selected, setSelected] = useState<Blessing | null>(null)
  const [result, setResult] = useState<Blessing | null>(null)
  const [showHint, setShowHint] = useState(false)
  const main = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const chooseTitle = useRef<HTMLHeadingElement>(null)
  const resultTitle = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    const content = main.current
    const model = stage.current
    if (!content || !model) return

    const context = gsap.context(() => {
      const media = gsap.matchMedia()
      media.add({
        wide: '(min-width: 821px)',
        narrow: '(max-width: 820px)',
        reduce: '(prefers-reduced-motion: reduce)',
      }, ({ conditions }) => {
        const narrow = !!conditions?.narrow
        const reduced = !!conditions?.reduce
        const sections = Array.from(content.querySelectorAll('section'))
        const movement = [
          { x: narrow ? 0 : .23, y: narrow ? .23 : .02, scale: 1 },
          { x: narrow ? 0 : -.25, y: narrow ? .21 : .035, scale: narrow ? .85 : .77 },
          { x: narrow ? 0 : .23, y: narrow ? .24 : .025, scale: narrow ? .87 : .89 },
          { x: narrow ? 0 : .23, y: narrow ? .22 : .02, scale: narrow ? .93 : 1 },
        ]

        const place = (index: number) => ({
          x: () => movement[index].x * window.innerWidth,
          y: () => movement[index].y * window.innerHeight,
          scale: movement[index].scale,
        })

        gsap.set(model, place(0))
        if (reduced) {
          let active = 0
          ScrollTrigger.create({
            trigger: content,
            start: 'top top',
            end: 'bottom bottom',
            onUpdate: () => {
              const threshold = window.innerHeight * .58
              const next = sections.reduce((current, section, index) =>
                section.getBoundingClientRect().top <= threshold ? index : current, 0)
              if (next !== active) {
                active = next
                gsap.set(model, place(active))
              }
            },
          })
          return
        }

        const timeline = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
        const copies = sections.map(section => section.querySelector('.copy'))

        function rebuildTimeline() {
          const viewport = window.innerHeight
          const distance = Math.max(content!.offsetHeight - viewport, 1)
          timeline.clear()
          timeline.set(model, place(0), 0)
          for (let index = 1; index < movement.length; index += 1) {
            const sectionTop = sections[index].offsetTop
            const start = Math.max(0, (sectionTop - viewport * .65) / distance)
            const end = Math.min(1, (sectionTop - viewport * .015) / distance)
            timeline.to(model, { ...place(index), duration: end - start }, start)
            timeline.fromTo(copies[index], { y: 22, opacity: .58 }, {
              y: 0, opacity: 1, duration: end - start,
            }, start)
          }
          timeline.to({}, { duration: 1 }, 0)
        }

        rebuildTimeline()
        ScrollTrigger.create({
          animation: timeline,
          trigger: content,
          start: 'top top',
          end: 'bottom bottom',
          scrub: .4,
          invalidateOnRefresh: true,
          onRefreshInit: rebuildTimeline,
        })
      })
      return () => media.revert()
    }, content)

    return () => context.revert()
  }, [])

  function goTo(title: HTMLHeadingElement | null) {
    title?.focus({ preventScroll: true })
    title?.closest('section')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
  }

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top"><span className="brand-mark" aria-hidden="true">✳</span> 香港年宵風車</a>
        <nav aria-label="網站導覽">
          <a href="#culture">風車文化</a>
          <a href="#choose">選一句祝福 <span aria-hidden="true">↗</span></a>
        </nav>
      </header>

      <main ref={main}>
        <div className="stage">
          <div ref={stage} className="stage-assembly">
            <div className="stage-disc" aria-hidden="true"><i /><i /></div>
            <Suspense fallback={(
              <div className="viewer" aria-busy="true" aria-hidden="true">
                <StaticPinwheel blessing={selected ?? '迎春接福'} />
              </div>
            )}>
              <Pinwheel blessing={selected ?? '迎春接福'} reducedMotion={reducedMotion} />
            </Suspense>
          </div>
        </div>

        <section id="top" className="chapter hero">
          <div className="chapter-inner">
            <div className="copy hero-copy">
              <p className="eyebrow"><span aria-hidden="true" /> 香港年宵文化</p>
              <h1>香港年宵<span>風車<span className="heading-star" aria-hidden="true">✦</span></span></h1>
              <p className="hero-intro">逛年宵，揀風車。<br />把一句新年祝福，交給風去轉。</p>
              <a className="scroll-link" href="#culture"><span aria-hidden="true">↓</span> 探索風車文化</a>
            </div>
            <span className="hero-index" aria-hidden="true">HONG KONG · LUNAR NEW YEAR</span>
          </div>
        </section>

        <section id="culture" className="chapter culture" aria-labelledby="culture-title">
          <div className="chapter-inner align-right">
            <div className="copy culture-copy">
              <p className="eyebrow"><span aria-hidden="true" /> 風車文化</p>
              <h2 id="culture-title">把好運<br />轉起來</h2>
              <p>過年前逛香港年宵，色彩鮮豔的風車是應節物品之一。轉動的風輪寄託了轉運、迎福的心意，也有人把它帶回家，為新一年討個好意頭。</p>
              <p>細看這款風車。雙旗立在頂端，一枚紅牌掛在中央。大小風輪各有自己的轉軸，迎風時，亮面的葉片會從不同角度反光。</p>
              <a className="text-link" href="#choose">揀一句新年祝福 <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>

        <section id="choose" className="chapter choose" aria-labelledby="choose-title">
          <div className="chapter-inner">
            <div className="copy choose-copy">
              <p className="eyebrow"><span aria-hidden="true" /> 動手揀風車</p>
              <h2 id="choose-title" ref={chooseTitle} tabIndex={-1}>送自己<br />一句祝福</h2>
              <form onSubmit={event => {
                event.preventDefault()
                if (!selected) {
                  setShowHint(true)
                  event.currentTarget.querySelector('input')?.focus()
                  return
                }
                setResult(selected)
                goTo(resultTitle.current)
              }}>
                <fieldset>
                  <legend>你的紅牌上想寫哪一句？</legend>
                  <div className="blessings">
                    {blessings.map(blessing => (
                      <label className="blessing" key={blessing.title}>
                        <input type="radio" name="blessing" value={blessing.title} checked={selected === blessing.title}
                          aria-describedby={showHint ? 'selection-hint' : undefined}
                          onChange={() => {
                            setSelected(blessing.title)
                            setShowHint(false)
                          }} />
                        <span className="blessing-copy">
                          <strong>{blessing.title}</strong>
                          <small>{blessing.description}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                {showHint && <p className="selection-hint" id="selection-hint" role="alert">請先揀一句祝福。</p>}
                <button className="primary" type="submit">查看我的風車 <span aria-hidden="true">↘</span></button>
                <p className="sr-only" aria-live="polite">{selected ? `中央紅牌已更新為${selected}` : ''}</p>
              </form>
            </div>
          </div>
        </section>

        <section id="result" className="chapter result" aria-labelledby="result-title">
          <div className="chapter-inner">
            <div className="copy result-copy">
              <p className="eyebrow"><span aria-hidden="true" /> 我的年宵風車</p>
              <h2 id="result-title" ref={resultTitle} tabIndex={-1} aria-live="polite">
                {result ? (selected ?? result) : <>帶一句<br />祝福回家</>}
              </h2>
              <p>{result ? blessings.find(blessing => blessing.title === selected)?.description : '揀好祝福，看看你的風車轉起來。'}</p>
              <button className="primary" type="button" onClick={() => goTo(chooseTitle.current)}>
                {selected ? '重新選擇' : '揀一句祝福'} <span aria-hidden="true">↑</span>
              </button>
            </div>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <span>香港年宵風車</span>
        <a href="#top">回到頂部 <span aria-hidden="true">↑</span></a>
      </footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
