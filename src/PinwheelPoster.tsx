export type Rotor = {x:number; y:number; radius:number; phase:number; tint:number}
const rotor = (x:number, y:number, radius:number, tint:number):Rotor =>
  ({x, y, radius, tint, phase: x * 3 + y * 5})
const pair = (x:number, y:number, radius:number, tint:number) =>
  [-1,1].map(sign => rotor(sign*x,y,radius,tint))
const crown = rotor(0,1.56,.32,2)
const pendant = rotor(0,.36,.34,3)
const base = rotor(0,-1.5,.38,3)
export const designs = [
  {name:'十輪雙鈴', wheels:[crown,...pair(.97,.99,.37,0),pendant,...pair(.97,-.04,.39,2),rotor(0,-.52,.58,0),...pair(.92,-1.09,.39,4),base]},
  {name:'九輪錦簇', wheels:[crown,...pair(.95,1,.39,2),...pair(1,.05,.4,1),rotor(0,-.35,.71,3),...pair(.92,-1,.39,0),rotor(0,-1.51,.41,1)]},
  {name:'七輪金環', wheels:[crown,...pair(.97,.81,.43,1),rotor(0,-.29,.76,0),...pair(1,-.91,.44,1),base]},
  {name:'五輪梅花', wheels:[crown,...pair(.88,.53,.46,3),rotor(0,-.48,.79,2),rotor(0,-1.61,.32,0)]},
  {name:'三輪迎春', wheels:[crown,rotor(0,-.46,.91,0),rotor(0,-1.71,.29,1)]},
]
export type Design = typeof designs[number]

export function StaticPinwheel({ blessing, design }: { blessing:string; design:Design }) {
  return (
    <div className="static-model">
      <i className="static-pole" />
      <i className="static-flag flag-left" />
      <i className="static-flag flag-right" />
      <span className="static-plaque">{blessing}</span>
      {design.wheels.map(wheel => (
        <i key={`${wheel.x}/${wheel.y}`} className={`static-wheel tint-${wheel.tint}`}
          style={{ left: `${50 + wheel.x * 30}%`, top: `${47 - wheel.y * 19}%`, width: `${wheel.radius * 55}%` }}>
          {Array.from({ length: 8 }, (_, index) => (
            <b key={index} style={{ transform: `rotate(${index * 45}deg)` }} />
          ))}
        </i>
      ))}
    </div>
  )
}
