export const wheels = [
  { x: 0, y: 1.57, radius: .39, phase: .2, tint: 0 },
  { x: -.91, y: 1.02, radius: .44, phase: .5, tint: 1 },
  { x: .91, y: 1.02, radius: .44, phase: .15, tint: 0 },
  { x: -.86, y: .20, radius: .43, phase: .42, tint: 0 },
  { x: .86, y: .20, radius: .43, phase: .45, tint: 1 },
  { x: 0, y: -.16, radius: .73, phase: .17, tint: 0 },
  { x: -.89, y: -.66, radius: .39, phase: .1, tint: 1 },
  { x: .89, y: -.66, radius: .39, phase: .51, tint: 0 },
  { x: 0, y: -1.02, radius: .36, phase: .35, tint: 1 },
]

export function StaticPinwheel({ blessing }: { blessing: string }) {
  return (
    <div className="static-model">
      <i className="static-pole" />
      <i className="static-flag flag-left" />
      <i className="static-flag flag-right" />
      <span className="static-plaque">{blessing}</span>
      {wheels.map(wheel => (
        <i key={`${wheel.x}/${wheel.y}`} className={`static-wheel ${wheel.tint ? 'static-wheel-gold' : ''}`}
          style={{ left: `${50 + wheel.x * 30}%`, top: `${47 - wheel.y * 19}%`, width: `${wheel.radius * 55}%` }}>
          {Array.from({ length: 6 }, (_, index) => (
            <b key={index} style={{ transform: `rotate(${index * 60}deg)` }} />
          ))}
        </i>
      ))}
    </div>
  )
}
