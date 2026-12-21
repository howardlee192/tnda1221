export function Folio({ number, children }: {number: string; children: string}) {
  return <p className="eyebrow"><b>{number}</b>{children}</p>
}

export function WindFan({level}:{level:number}) {
  return <svg viewBox="0 0 112 66" aria-hidden="true" stroke="currentColor" fill="none" strokeWidth="1.4">
    <path className="fan-paper" d="M2 30Q56 -25 110 30L77 63Q56 43 35 63Z"/>
    <path d="M8 31Q56 -17 104 31M32 59Q56 35 80 59"/>
    {level===0
      ? <g transform="translate(56 29)">{[0,72,144,216,288].map(a=><ellipse key={a} transform={`rotate(${a})`} cy="-7" rx="3.8" ry="6.3"/>)}<circle r="2.2" fill="currentColor"/></g>
      : <g strokeLinecap="round" strokeWidth="1.9">
        <path d="M32 28H61a5 5 0 1 0-5-5M41 34H69a4 4 0 1 0-4 4"/>
        {level===2 && <path d="M36 22H46a3 3 0 1 0-3-3M68 28H79a4 4 0 1 0-4-4M46 40h12"/>}
      </g>}
  </svg>
}

export function PrintFrame({label}:{label:string}) {
  return <div className="print-frame" aria-hidden="true">
    <i className="sun" />
    <div className="window-paper" />
    <span className="side-title">{label}</span>
    <svg className="knot" viewBox="0 0 138 85" fill="none" stroke="currentColor" strokeWidth="4">
      <path d="M2 70C46 70 18 28 49 29S67 59 83 54C105 47 100 22 84 25S57 58 47 55C24 49 34 19 48 25S74 66 91 65Q118 65 132 40"/>
      <path d="M64 40C26 3 101 3 65 40C32 76 99 79 65 40Z"/>
    </svg>
  </div>
}
