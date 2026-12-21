import { blessings, dressOpening, WishMark, type Wish } from './Wish'
import type { CSSProperties } from 'react'
import { ArchivePhoto } from './ArchivePhoto'
import { lazy, StrictMode, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { StaticPinwheel, designs } from './PinwheelPoster'
import { Fair } from './Fair'
import { Folio, PrintFrame, WindFan } from './PrintDetails'
import './style.css'
import './folio.css'

const Pinwheel = lazy(() => import('./Pinwheel'))

const shots = [
  { side: 0, yaw: .21, pitch: -.12, distance: 8.9, targetY: .12 },
  { side: .24, yaw: .9, pitch: .18, distance: 5.7, targetY: .45 },
  { side: -.25, yaw: -.36, pitch: .08, distance: 8.05, targetY: -.09 },
  { side: .25, yaw: .91, pitch: -.24, distance: 3.45, targetY: -.23 },
  { side: .22, yaw: 0, pitch: 0, distance: 8.15, targetY: -.11 },
  { side: .18, yaw: -.27, pitch: .04, distance: 8.1, targetY: -.11 },
]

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

// Each span is a natural break unit. Keep its punctuation and quoted names together.
function Prose({ phrases }: { phrases: readonly string[] }) {
  return <p className="prose">{phrases.map((phrase, i) =>
    <span key={i}>{phrase}</span>
  )}</p>
}

function App() {
  const [year,setYear]=useState(2012)
  const [view,setView]=useState(0)
  const [wind,setWind]=useState(1)
  const [design, setDesign] = useState(designs[0])
  const [selected, setSelected] = useState<Blessing | null>(null)
  const [result, setResult] = useState<Blessing | null>(null)
  const wish = result ? blessings.find(item => item.title === (selected ?? result)) : undefined
  const [frameId, setFrameId] = useState("top")
  const [chapter, setChapter] = useState('top')
  const [showHint, setShowHint] = useState(false)
  const main = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const cameraShot = useRef<{ yaw: number; pitch: number; distance: number; targetY: number }>({ ...shots[0] })
  const chooseTitle = useRef<HTMLHeadingElement>(null)
  const resultTitle = useRef<HTMLHeadingElement>(null)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    const content = main.current
    const model = stage.current
    if (!content || !model) return

    const sections = Array.from(content.querySelectorAll('section'))
    const mobile = window.matchMedia('(max-width: 820px)')
    const shot = cameraShot.current
    const poses = sections.map((section, index) => ({
      section, ...shots[index],
      show: section.id !== 'culture',
    }))

    const ease = gsap.parseEase('power2.inOut')
    function update() {
      const height = window.innerHeight
      const bounds = poses.map(pose => pose.section.getBoundingClientRect())
      const opening = gsap.utils.clamp(0, 1, bounds[0].bottom / height)
      const index = bounds.reduce((last, rect, i) => rect.top <= height * .5 ? i : last, 0)
      const current = poses[index]
      setChapter(current.section.id)
      // On small screens the viewer travels with the space below each chapter's copy.
      if (mobile.matches) {
        const viewerHeights = poses.map(({section}) => {
          const compact = section.id === 'choose' || section.id === 'wheels' || section.id === 'result'
          return Math.min(height * (compact ? .38 : .5), window.innerWidth * (compact ? .98 : 1.14))
        })
        const slot = bounds.findIndex((bound, i) => poses[i].show &&
          bound.bottom > 12 + viewerHeights[i] / 2 && bound.bottom - viewerHeights[i] / 2 - 12 < height)
        const visible = slot >= 0
        const viewerHeight = viewerHeights[slot] ?? height
        const y = visible ? bounds[slot].bottom - viewerHeight - (slot===0 ? 72 : 12) : height
        const edge = Math.min(y + viewerHeight / 2, height - y - viewerHeight / 2)
        const opacity = reducedMotion ? Number(visible) : gsap.utils.clamp(0, 1, edge / (viewerHeight * .44))
        gsap.set(model, { x: 0, y, autoAlpha: opacity })
        if (visible) {
          const frame = poses[slot]
          setFrameId(frame.section.id)
          const drift = reducedMotion ? 0 : gsap.utils.clamp(-1, 1, bounds[slot].top / height)
          shot.yaw = frame.yaw + drift * .48
          shot.distance = frame.distance + drift * .65 - (slot === 0 ? 2.1 : 0)
          shot.targetY = frame.targetY
          shot.pitch = frame.pitch
        }
        return
      }

      setFrameId(current.section.id)
      const nextIndex = bounds.findIndex(bound => bound.top > 0)
      const next = nextIndex < 0 ? current : poses[nextIndex]
      const previous = poses[nextIndex - 1] ?? current
      const fraction = nextIndex < 0 ? 1 : gsap.utils.clamp(0, 1, 1 - bounds[nextIndex].top / height)
      const progress = ease(fraction)
      const mix = (a: number, b: number) => gsap.utils.interpolate(a, b, progress)

      for (const key of ['yaw', 'pitch', 'distance', 'targetY'] as const) {
        shot[key] = reducedMotion ? current[key] : mix(previous[key], next[key])
      }

      // Keep the opening model inside the whitespace between the two title blocks.
      shot.distance += Math.max(0, 12.8 * height / window.innerWidth - shots[0].distance) * opening
      const side = reducedMotion ? current.side : mix(previous.side, next.side)
      const crossing = previous.side * next.side < 0
      const fade = crossing ? Math.min(1, Math.abs(progress - .5) * 3) : 1
      // Keep the image plate clear even when scroll anchoring shifts the chapter by a few pixels.
      const inArchive = bounds[1].top <= 48 && bounds[1].bottom >= height - 48
      const visible = inArchive ? 0 : reducedMotion ? Number(current.show) : fade * mix(Number(previous.show), Number(next.show))
      const lift = reducedMotion ? Number(index === 0) : ease(opening)
      gsap.set(model, { x: window.innerWidth * side, y: height * .055 * lift, autoAlpha: visible })
    }
    const trigger = ScrollTrigger.create({ onUpdate: update, onRefresh: update })
    const observer = new ResizeObserver(update)
    observer.observe(content)
    update()
    return () => {
      observer.disconnect()
      trigger.kill()
    }
  }, [reducedMotion])

  function goTo(title: HTMLHeadingElement | null) {
    title?.focus({ preventScroll: true })
    title?.closest('section')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' })
  }

  return (
    <>
      <header className="site-header" data-opening={chapter === 'top'}>
        <a className="masthead" href="#top" aria-label="香港年宵風車，回到首頁並重播開場" onClick={event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
          event.preventDefault()
          if (location.hash !== '#top') history.pushState(null, '', '#top')
          window.scrollTo({ top: 0, behavior: 'instant' })
          playOpening()
        }}>香港年宵風車</a>
        <nav aria-label="章節導覽">
          <a href="#culture" aria-current={chapter === 'culture' ? 'location' : undefined}>維園年宵</a>
          <a href="#flags" aria-current={chapter === 'flags' ? 'location' : undefined}>雙旗</a>
          <a href="#wheels" aria-current={chapter === 'wheels' ? 'location' : undefined}>風輪</a>
          <a href="#choose" aria-current={['choose', 'result'].includes(chapter) ? 'location' : undefined}>揀風車</a>
        </nav>
      </header>

      <main ref={main}>
        <div className="stage">
          <div ref={stage} className="stage-assembly" data-scene={frameId}>
            <PrintFrame label={frameId==='flags' ? ['雙旗','紅牌','側看'][view] : frameId==='wheels' ? ['無風','微風','大風'][wind] : design.name} />
            <Suspense fallback={(
              <div className="viewer" aria-busy="true" aria-hidden="true">
                <StaticPinwheel design={design} blessing={selected ?? '迎春接福'} />
              </div>
            )}>
              <Pinwheel view={chapter==="flags"?view:0} wind={chapter==="wheels"?wind:1} design={design} blessing={selected ?? '迎春接福'} reducedMotion={reducedMotion} shot={cameraShot} />
            </Suspense>
          </div>
        </div>

        <section id="top" className="chapter hero">
          <div className="market-print" aria-hidden="true">
            <img src={import.meta.env.BASE_URL + 'market.svg'} width="1536" height="466" alt="" />
            <img src={import.meta.env.BASE_URL + 'market.svg'} width="1536" height="466" alt="" />
          </div>
          <Fair design={design} onPick={setDesign} />
          <div className="hero-copy">
            <h1><span className="sr-only">香港</span><span className="fair">年宵</span><span className="wheel">風車</span></h1>
            <p className="hero-intro">人潮擠滿花市，<br />一架風車在人頭上轉。</p>
            <a className="scroll-link" href="#culture">行年宵 <span aria-hidden="true">↓</span></a>
          </div>
        </section>

        <section id="culture" className="chapter archive" aria-labelledby="culture-title">
          <div className="archive-inner">
            <div className="copy archive-copy">
              <Folio number="壹">銅鑼灣・維多利亞公園</Folio>
              <h2 id="culture-title">{year===2012?'維園，入夜前':'天光，開檔了'}</h2>
              <Prose phrases={year === 2012
                ? ['燈一盞盞亮起來。', '前面的人', '抱著年花，', '後面的人', '把風車舉高，', '怕壓皺了', '那一片薄箔。', '跟著那點紅，', '慢慢往前行。']
                : ['白天從高處望下去，', '紅白藍帳篷', '一行接一行。', '到了地面，', '抬頭找', '兩面小紅旗，', '就知道', '風車檔在哪裏。']} />
            </div>
            <div className="archive-photos" data-year={year}>
              <div className="years" role="group" aria-label="切換維園照片">
                {[2012,2016].map(y=><button type="button" key={y} aria-pressed={year===y} onClick={()=>setYear(y)}>{y} 舊照</button>)}
              </div>
              <figure aria-hidden={year!==2012}>
                <ArchivePhoto key={year} year={2012} />
                <figcaption>
                  <strong>2012 年 1 月 22 日 · 維園年宵市場黃昏</strong>
                  <span><a href="https://commons.wikimedia.org/wiki/File:HK_CWB_維園年宵市場_Victoria_Park_Fair_-_evening_visitors_Rosedale_Hotel_Jan-2012.jpg">Zhu Fok Gam／Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · 縮圖</span>
                </figcaption>
              </figure>
              <figure aria-hidden={year!==2016}>
                <ArchivePhoto key={year} year={2016} />
                <figcaption>
                  <strong>2016 年 2 月 6 日 · 維園年宵花市</strong>
                  <span><a href="https://commons.wikimedia.org/wiki/File:2016_Lunar_New_Year_Fair_at_the_Victoria_Park,_Causeway_Bay_(Hong_Kong).jpg">Malcolm Koo／Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> · 縮圖</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        <section id="flags" className="chapter culture flag-detail" aria-labelledby="flags-title">
          <div className="chapter-inner align-right">
            <div className="copy culture-copy">
              <Folio number="貳">風車檔</Folio>
              <h2 id="flags-title"><span>兩面旗</span><span>一張紅牌</span></h2>
              <Prose phrases={[
                '「揀邊架好？」', '把風車側一側。', '風輪架在前頭，', '紅牌固定在後面。',
                '輪子轉得再快，', `那句「${selected ?? '迎春接福'}」`, '還是朝著你。',
              ]} />
              <div className="switches" role="group" aria-label="觀察角度">{['看全貌','讀紅牌','看側面'].map((t,i)=><button key={t} type="button" aria-pressed={view===i} onClick={()=>setView(i)}>{t}</button>)}</div>
            </div>
          </div>
        </section>

        <section id="wheels" className="chapter culture wheel-detail" aria-labelledby="wheels-title">
          <div className="chapter-inner">
            <div className="copy culture-copy">
              <Folio number="參">試風</Folio>
              <h2 id="wheels-title"><span>風</span>來了</h2>
              <Prose phrases={['走出帳篷，', '迎面吹來', '一陣風。', ...[
                ['風停下來，', '才看清', '每片亮箔', '都向同一邊捲。'],
                ['小輪先閃了一下，', '接著大輪', '也轉過來。', '試試看，', '風再大一點會怎樣？'],
                ['輪心的金花', '留在原地，', '亮箔的顏色', '卻連成了一圈。', '過年買風車，', '也想趁這陣風，', '轉個好運。'],
              ][wind]]} />
              <div className="switches wind-switch" role="group" aria-label="風力">{['無風','微風','大風'].map((t,i)=><button key={t} type="button" aria-pressed={wind===i} onClick={()=>setWind(i)}><WindFan level={i}/>{t}</button>)}</div>
              <a className="text-link" href="#choose">揀風車與祝福 <span aria-hidden="true">↓</span></a>
            </div>
          </div>
        </section>

        <section id="choose" className="chapter choose" aria-labelledby="choose-title">
          <div className="chapter-inner">
            <div className="copy choose-copy">
              <Folio number="肆">把好運帶回家</Folio>
              <h2 id="choose-title" ref={chooseTitle} tabIndex={-1}>揀架風車</h2>
              <div className="designs" role="group" aria-label="風車款式">
                {designs.map(item => (
                  <button key={item.name} type="button" aria-pressed={design === item} onClick={() => setDesign(item)}>
                    <svg viewBox="-1.55 -2 3.1 4.5" aria-hidden="true">
                      <path d="M0 2.5V-1.6M-1.25-.95L-.55-1.97 0-1.56 .55-1.97 1.25-.95" fill="none" stroke="currentColor" strokeWidth=".07"/>
                      {item.wheels.map((w,i)=><circle key={i} cx={w.x} cy={-w.y} r={w.radius*.88} fill="currentColor"/>)}
                    </svg>
                    {item.name}
                  </button>
                ))}
              </div>
              <form onSubmit={event => {
                event.preventDefault()
                if (!selected) {
                  setShowHint(true)
                  event.currentTarget.querySelector('input')?.focus()
                  return
                }
                setResult(selected)
                playOpening(blessings.find(item => item.title === selected))
                resultTitle.current?.focus({preventScroll:true})
                resultTitle.current?.closest('section')?.scrollIntoView({behavior:'instant'})
              }}>
                <fieldset>
                  <legend>再揀一句祝福</legend>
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

        <section id="result" className="chapter result" aria-labelledby="result-title"
          style={wish ? {backgroundColor:wish.paper, '--red':wish.ink} as CSSProperties : undefined}>
          <div className="chapter-inner">
            <div className="copy result-copy" data-ready={!!result}>
              <Folio number="伍">回家路上</Folio>
              <div className="wish-seal">
              <h2 id="result-title" ref={resultTitle} tabIndex={-1} aria-live="polite">
                {result ? (selected ?? result) : <>帶一句<br />祝福回家</>}
              </h2>
              {wish && <WishMark wish={wish}/>}
              </div>
              <Prose phrases={(wish?.description ?? '揀好祝福，看看你的風車轉起來。').split(/(?<=，)/)} />
              <div className="wish-actions">
              <button className="primary" type="button" onClick={() => goTo(chooseTitle.current)}>
                {selected ? '重新選擇' : '揀一句祝福'} <span aria-hidden="true">↑</span>
              </button>
              {wish && !reducedMotion && <button className="primary" type="button" onClick={() => playOpening(wish)}>再吹一次</button>}
              </div>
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

// This lives outside React so chapter changes and StrictMode never replay the opening.
const openingTemplate = document.getElementById('entrance')
let stopOpening: (() => void) | undefined

function playOpening(wish?: Wish) {
  if (!openingTemplate) return
  stopOpening?.()
  const entrance = openingTemplate.cloneNode(true) as HTMLElement
  if (wish) dressOpening(entrance,wish)
  document.body.prepend(entrance)
  stopOpening = finishOpening
  const listeners = new AbortController()
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const timeout = window.setTimeout(finishOpening, wish ? 4100 : 2600)
  function finishOpening() {
    window.clearTimeout(timeout)
    listeners.abort()
    entrance.remove()
    stopOpening = undefined
  }
  const options = { signal: listeners.signal }
  if (motion.matches) finishOpening()
  else {
    entrance.addEventListener('animationend', event => {
      if (event.animationName === 'unfold') finishOpening()
    }, options)
    motion.addEventListener('change', finishOpening, options)
    window.addEventListener('keydown', finishOpening, options)
    window.addEventListener('wheel', finishOpening, options)
    window.addEventListener('pointerdown', finishOpening, options)
    entrance.classList.add('open')
  }
}

openingTemplate?.remove()
playOpening()
