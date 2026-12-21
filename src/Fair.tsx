import { useRef } from 'react'
import { designs, type Design } from './PinwheelPoster'

export function Fair({design, onPick}:{design:Design; onPick:(item:Design)=>void}) {
  const start=useRef<number|null>(null)
  const swiped=useRef(false)
  const index=designs.indexOf(design)
  const at=(d:number)=>designs[(index+d+designs.length)%designs.length]
  return <>
    <div className="stall" aria-hidden="true">
      {['left','right'].map(side=><svg key={side} className={side} viewBox="0 0 260 230" fill="none" stroke="currentColor">
        <path d="M1 229V35Q1 1 35 1H260M9 213V42Q9 9 42 9H240M18 142V85Q18 68 34 68H58Q68 68 68 58V34Q68 18 85 18H188"/>
        <path d="M18 164C18 113 72 138 72 103C72 83 47 83 47 99C47 112 62 110 60 101M18 181C18 130 83 141 83 104C83 76 44 67 37 95C30 118 66 126 68 101"/>
        <path d="M75 82C114 88 108 49 146 49H194Q210 49 210 33M82 76C108 76 112 41 144 41H183Q195 41 195 30M95 59L108 46 95 33 82 46Z"/>
        <g transform="translate(38 38)">
          {Array.from({length:8},(_,i)=><path key={i} transform={`rotate(${i*45})`} d="M0 0Q-7 -14 5 -24L12 -14Q4 -13 0 0Z"/>)}
          <circle r="4" fill="currentColor"/>
        </g>
      </svg>)}
      <span>歲晚行花市</span><span>迎風轉好運</span>
    </div>
    <div className="dial" role="group" aria-label="轉動選款盤"
      onPointerDown={e=>{swiped.current=false; start.current=e.clientX}}
      onClickCapture={e=>{if(e.detail && swiped.current){e.preventDefault();e.stopPropagation()}}}
      onKeyDown={e=>{
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
          e.preventDefault()
          onPick(at(e.key==='ArrowLeft'?-1:1))
        }
      }}
      onPointerCancel={()=>{start.current=null}}
      onPointerUp={e=>{
        if(start.current!==null && Math.abs(e.clientX-start.current)>32) {
          swiped.current=true
          onPick(at(e.clientX<start.current?1:-1))
          start.current=null
        }
      }}>
      <svg viewBox="0 0 460 105" aria-hidden="true" fill="none" stroke="currentColor">
        <path fill="var(--paper)" d="M0 105Q230 -91 460 105Z"/>
        <path d="M14 105Q230 -77 446 105M224 21L230 15 236 21 230 27Z"/>
        {Array.from({length:33},(_,i)=><path key={i} transform={`rotate(${(i-16)*2.35} 230 331)`} d={i===16?'':i%4?'M230 18v4':'M230 18v9'}/>)}
      </svg>
      <button type="button" aria-label={`上一款，${at(-1).name}`} onClick={()=>onPick(at(-1))}>←</button>
      <a draggable={false} href="#culture" aria-live="polite"><strong key={design.name}>{design.name}</strong>入花市 ↓</a>
      <button type="button" aria-label={`下一款，${at(1).name}`} onClick={()=>onPick(at(1))}>→</button>
    </div>
  </>
}
