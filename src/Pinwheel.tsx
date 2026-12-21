import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject, ReactNode } from 'react'
import {
  Shape, ShapeGeometry, Path, RepeatWrapping, TubeGeometry, CatmullRomCurve3, BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group,
  MathUtils, MeshStandardMaterial, PMREMGenerator, SRGBColorSpace, Vector3,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { StaticPinwheel, designs, type Design, type Rotor } from './PinwheelPoster'


const brass = new MeshStandardMaterial({ color: '#eab44c', roughness: .29, metalness: .64 })
const metal = new MeshStandardMaterial({ color:'#ffdc83', metalness:.87, roughness:.19, side:DoubleSide })
const inks = ['#d30930','#ffbe16','#b30848','#fff4df','#486e32','#930019']
function printedFilm(pattern:number) {
  const map = makePrint(c => {
    c.fillStyle=inks[pattern]
    c.fillRect(0,0,512,512)
    if (pattern===2 || pattern===4) {
      const bands = pattern===2 ? ['#b8003c','#f91f64','#fff6f7','#00939b','#1d4998','#ffcf47','#b9002b'] : ['#193d1e','#789c22','#eacd18','#ffeb68','#3a4a19']
      for(let i=0;i<20;i++) {
        c.fillStyle=bands[i%bands.length]
        c.fillRect(0,i*32,512,33)
      }
    } else if (pattern===1 || pattern===3) {
      c.fillStyle=pattern===1?'#dc4605':'#c00536'
      for(let i=-1;i<10;i++)for(let j=-1;j<12;j++){
        c.save()
        c.translate(i*64+(j%2)*32,j*48)
        c.scale(1,.75)
        c.rotate(Math.PI/4)
        c.fillRect(-22,-22,44,44)
        c.restore()
      }
    } else if(pattern===0) {
      c.fillStyle='#ffcd40'
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        c.beginPath()
        for(let k=0;k<10;k++){
          const a=k*Math.PI/5, r=k%2?14:35
          c.lineTo(i*155+(j%2)*79+r*Math.sin(a),j*180+70-r*Math.cos(a))
        }
        c.fill()
      }
    }
  })
  return new MeshStandardMaterial({map, metalness:.84, roughness:.145, side:DoubleSide,envMapIntensity:1.38})
}
const films=inks.map((_,i)=>printedFilm(i))
const patterns=[
  [0,5,0,5,0,5,0,5],[1,0,1,5,1,0,1,5],[2,5,2,0,2,5,2,5],
  [3,0,1,5,3,0,1,5],[4,1,4,4,4,1,4,4],
]

// A thin sheet rolls over the trailing edge. The skewed outer cut forms a pointed tip.
function foldedBlade() {
  const geometry=new BufferGeometry()
  const vertices:number[]=[], uv:number[]=[], faces:number[]=[]
  const rows=18, cols=16
  for(let i=0;i<=rows;i++) for(let j=0;j<=cols;j++){
    const u=i/rows, v=j/cols
    const reach=u*(.95-.54*v)
    const curl=v*3.75-.6
    const width=Math.pow(u,.7)
    const x=reach+.09*width*Math.sin(v*Math.PI)
    const y=width*(.43*Math.sin(curl)-.13)+.12*u*u
    const z=width*(.21*Math.cos(curl)+.015)+.19*Math.sin(u*Math.PI)+.013*u*Math.sin(17*u+v*5)
    const twist=.88*u-.54
    vertices.push(x*Math.cos(twist)-y*Math.sin(twist),x*Math.sin(twist)+y*Math.cos(twist),z)
    uv.push(u,v)
    const k=i*(cols+1)+j
    if(i<rows&&j<cols)faces.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2)
  }
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}
const bladeGeometry=foldedBlade()
const flower=new Shape()
for(let k=0;k<=192;k++){
  const a=k*Math.PI/96, r=.135+.059*Math.cos(8*a)
  const x=r*Math.cos(a),y=r*Math.sin(a)
  if(k===0) flower.moveTo(x,y)
  else flower.lineTo(x,y)
}
for(let k=0;k<8;k++){
  const hole=new Path(), a=k*Math.PI/4
  hole.absellipse(.11*Math.cos(a),.11*Math.sin(a),.048,.016,0,Math.PI*2,true,a)
  flower.holes.push(hole)
}
const rosette=new ShapeGeometry(flower)
function Wheel({ wheel, index, animate, wind=1 }: { wind?:number; wheel:Rotor; index:number; animate:boolean }) {
  const wheelRef=useRef<Group>(null)
  useFrame(({clock},delta)=>{
    if(animate && wheelRef.current)
      wheelRef.current.rotation.z+=Math.min(delta,.05)*[0,1,8][wind]*(.24+.33*Math.sin(clock.elapsedTime*.91+index*.3)**2)/(.54+wheel.radius)
  })
  return <group position={[wheel.x,wheel.y,.24]} scale={wheel.radius} rotation-z={wheel.phase}>
    <group ref={wheelRef}>
      {patterns[wheel.tint].map((ink,i)=>
        <mesh key={i} geometry={bladeGeometry} material={films[ink]} rotation-z={i*Math.PI/4} />)}
    </group>
    <mesh geometry={rosette} scale={1.24} position-z={.28} material={metal}/>
    <mesh position-z={.29} material={brass}><sphereGeometry args={[.055,12,8]} /></mesh>
  </group>
}
const wrap=makePrint(c=>{
  c.fillStyle='#ffca36'
  c.fillRect(0,0,512,512)
  for(let i=-1;i<=2;i++){
    c.fillStyle='#c30b35'
    c.beginPath()
    c.moveTo(0,i*512)
    c.lineTo(512,(i-1)*512)
    c.lineTo(512,(i-1)*512+252)
    c.lineTo(0,i*512+252)
    c.fill()
  }
})
wrap.wrapS=wrap.wrapT=RepeatWrapping
const wrapped=new MeshStandardMaterial({map:wrap,roughness:.32,metalness:.31})
type Point=[number,number,number]
function Cane({points,radius=.018}:{points:Point[];radius?:number}){
  const geometry=useMemo(()=>{
    const curve=new CatmullRomCurve3(points.map(p=>new Vector3(...p)))
    const tube=new TubeGeometry(curve,Math.max(12,points.length*10),radius,9,false)
    const uv=tube.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i)*curve.getLength()/.17)
    return tube
  },[points,radius])
  return <mesh geometry={geometry} material={wrapped}/>
}
function Frame({design}:{design:Design}){
  const outer=design.wheels.filter(w=>w.x>0)
  const last=design.wheels[design.wheels.length-1]
  return <>
    <Cane points={[[0,-2.63,-.11],[0,1.65,-.11]]} radius={.028}/>
    {[-1,1].map(s=><group key={s} scale-x={s}>
      <Cane points={[[0,.05,-.12],[.42,.47,-.14],[.48,1.46,-.13],[.59,2.1,-.13]]}/>
      {outer.length>0 && <>
        <Cane points={[[0,last.y+.12,-.09],...outer.slice().reverse().map<Point>(w=>[w.x,w.y,-.09]),[.57,1.49,-.09]]}/>
        <Cane points={[[0,-.43,-.1],[outer[0].x,outer[0].y,-.1]]}/>
        {outer.length>1 && <Cane points={[[0,.42,-.1],[outer[1].x,outer[1].y,-.1]]}/>}
      </>}
      {design===designs[0] && <group position={[.98,.83,-.05]}>
        <Cane points={[[0,.38,0],[.23,.18,0],[.21,-.13,0],[0,-.23,0],[-.22,-.11,0],[-.22,.2,0],[0,.38,0]]} radius={.016}/>
        <Rod from={[0,-.23,0]} to={[0,-.36,0]} radius={.009}/>
        <mesh material={metal} position-y={-.38}><cylinderGeometry args={[.051,.084,.09,20]}/></mesh>
        <mesh material={metal} position-y={-.43}><sphereGeometry args={[.027,10,8]}/></mesh>
      </group>}
    </group>)}
    {design.wheels.map((w,i)=><Rod key={i} from={[w.x,w.y,-.12]} to={[w.x,w.y,.24+w.radius*.29]} radius={.015}/>)}
  </>
}

function Rod({ from, to, radius = .026 }: { from: [number, number, number]; to: [number, number, number]; radius?: number }) {
  const start = new Vector3(...from)
  const end = new Vector3(...to)
  const direction = end.clone().sub(start)
  const middle = start.addScaledVector(direction, .5)
  const axis = new Vector3(0, 1, 0)
  return (
    <group position={middle}>
      <mesh material={brass} onUpdate={mesh => mesh.quaternion.setFromUnitVectors(axis, direction.clone().normalize())}>
        <cylinderGeometry args={[radius, radius, direction.length(), 6]} />
      </mesh>
    </group>
  )
}

function makePrint(draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const context = canvas.getContext('2d')
  if (context) draw(context)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function paintPlaque(context: CanvasRenderingContext2D, blessing: string) {
  context.fillStyle = '#c40e29'
  context.fillRect(0, 0, 512, 512)
  context.strokeStyle = '#f2b64e'
  context.lineWidth = 7
  context.strokeRect(16, 16, 480, 480)
  context.lineWidth = 2
  context.strokeRect(35, 35, 442, 442)
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = '124px Kesong, serif'
  context.fillStyle = '#ffdc81'
  Array.from(blessing).forEach((letter, index) => {
    context.fillText(letter, index < 2 ? 344 : 168, index % 2 ? 282 : 131)
  })
  context.font='32px Kesong'
  context.fillText('香 港 年 宵',256,374)
  for(const x of [32,480]) for(let y=40;y<485;y+=32){
    context.beginPath()
    context.ellipse(x,y,12,18,0,0,Math.PI*2)
    context.stroke()
  }
  const corner = 58
  for (const x of [corner, 512 - corner]) {
    for (const y of [corner, 512 - corner]) {
      context.save()
      context.translate(x, y)
      context.rotate(Math.PI / 4)
      context.fillRect(-9, -9, 18, 18)
      context.restore()
    }
  }
}

function Plaque({ blessing }: { blessing: string }) {
  const texture = useMemo(() => makePrint(context => paintPlaque(context, blessing)), [blessing])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <group position={[0, .89, -.04]}>
      <mesh material={brass}>
        <boxGeometry args={[.73, .91, .042]} />
      </mesh>
      <mesh position-z={.024}>
        <planeGeometry args={[.72, .9]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  )
}

function makeFlagGeometry() {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([0,0,0, .48,.57,-.06,1.28,-.68,.07],3))
  geometry.setAttribute('uv',new Float32BufferAttribute([0,.544,.375,1,1,0],2))
  geometry.computeVertexNormals()
  return geometry
}
const flagGeometry=makeFlagGeometry()
function Flags(){
  const prints=useMemo(()=>[-1,1].map(side=>makePrint(c=>{
    const silk=c.createLinearGradient(0,0,512,380)
    silk.addColorStop(0,'#ab0421')
    silk.addColorStop(.35,'#f2384d')
    silk.addColorStop(.89,'#ba001f')
    c.fillStyle=silk
    c.fillRect(0,0,512,512)
    c.save()
    c.translate(227,196)
    c.rotate(.72)
    c.strokeStyle=c.fillStyle='#ffd167'
    c.lineWidth=1.9
    // Interlocking scales and a curling crest follow a serpentine spine.
    for(let i=0;i<46;i++){
      const t=i/45, x=164-294*t, y=25*Math.sin(t*13)-7
      const r=3+15*Math.sin(t*2.6)
      c.beginPath()
      c.arc(x,y,r,0,2*Math.PI)
      c.moveTo(x+5,y)
      c.arc(x,y,5,0,2*Math.PI)
      c.moveTo(x,y-r)
      c.lineTo(x+10,y-r*1.56)
      c.stroke()
    }
    c.lineWidth=5
    c.stroke(new Path2D('M-119 1l-22 -27 -38 4 18 7 -30 9 8 12 37 1 -29 14 33 1 23 -14 M-134 -17l-15 -25 21 12 -6 -19 29 31 M-170 0 Q-216 -35 -202 3 M-165 9 Q-191 44 -217 18 M-62 -31l-10 -24 -37 -2 M20 17l-10 27 -32 0 M82 -35l20 -25 25 5'))
    c.scale(side,1)
    c.font='42px Kesong'
    c.textAlign='center'
    c.fillText(side===1?'龍馬精神':'迎春接福',-side*32,72)
    c.restore()
  })),[])
  useEffect(()=>()=>prints.forEach(t=>t.dispose()),[prints])
  return <>{[-1,1].map((side,i)=><mesh key={side} position={[side*.1,1.54,-.07]} geometry={flagGeometry} scale-x={side}>
    <meshBasicMaterial side={DoubleSide} map={prints[i]}/>
  </mesh>)}</>
}

function Environment() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const studio = new RoomEnvironment()
    const generator = new PMREMGenerator(gl)
    const environment = generator.fromScene(studio, .06)
    scene.environment = environment.texture
    return () => {
      scene.environment = null
      environment.dispose()
      generator.dispose()
      studio.dispose()
    }
  }, [gl, scene])
  return null
}

function Model({ wind, design, blessing, angle, animate }: { wind:number; design: Design; blessing: string; angle: MutableRefObject<number>; animate: boolean }) {
  const modelRef = useRef<Group>(null)
  useFrame(({ clock }, delta) => {
    if (modelRef.current) {
      const time = clock.elapsedTime
      modelRef.current.position.y = animate ? .02 - (1 - MathUtils.smoothstep(time, .25, 2.4)) * 5 : .02
      modelRef.current.rotation.z = animate ? Math.sin(time * .63) * .031 - .045 : 0
      modelRef.current.rotation.y = animate
        ? MathUtils.damp(modelRef.current.rotation.y, angle.current, 12, delta)
        : angle.current
    }
  })
  return (
    <group ref={modelRef} position-y={.02}>
      <Frame design={design} />
      <Flags />
      <Plaque blessing={blessing} />
      {design.wheels.map((wheel, index) => (
        <Wheel key={`${wheel.x}/${wheel.y}`} wind={wind} wheel={wheel} index={index} animate={animate} />
      ))}
    </group>
  )
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}



type CameraShot = { yaw: number; pitch: number; distance: number; targetY: number }

function ShotCamera({ shot,view,still }: { view:number; still:boolean; shot: MutableRefObject<CameraShot> }) {
  const blend=useRef([0,0])
  useFrame(({ camera,size },delta) => {
    const [close,side]=blend.current=blend.current.map((v,i)=>still?Number(view===i+1):MathUtils.damp(v,Number(view===i+1),8,delta))
    const base=1-close-side
    const yaw=shot.current.yaw*base+side*1.18
    const pitch=shot.current.pitch*base
    const plaqueDistance=size.width<=820 ? 2.9 : Math.max(4.85,7.65*size.height/size.width)
    const distance=shot.current.distance*base+close*plaqueDistance+side*5.3
    const targetY=shot.current.targetY*base+close*.96+side*.83
    const orbit = distance * Math.cos(pitch)
    camera.position.set(
      orbit * Math.sin(yaw),
      targetY + distance * Math.sin(pitch),
      orbit * Math.cos(yaw),
    )
    camera.lookAt(0, targetY, 0)
  })

  return null
}

export default function Pinwheel({ view, wind, design, blessing, reducedMotion, shot }: {
  blessing: string
  view:number
  wind:number
  design: Design
  reducedMotion: boolean
  shot: MutableRefObject<CameraShot>
}) {
  const angle = useRef(0)
  const drag = useRef<{ id: number; x: number; y: number; start: number; active: boolean } | null>(null)
  useEffect(() => { angle.current=0; setDragged(false) }, [view])
  const [printReady, setPrintReady] = useState(false)
  const [dragged, setDragged] = useState(false)
  useEffect(() => {
    Promise.allSettled([
      document.fonts.load('124px Kesong', '迎春接福心想事成四方貴人'),
      document.fonts.load('144px Kesong', '福'),
    ]).then(() => setPrintReady(true))
  }, [])
  const [contextLost, setContextLost] = useState(false)
  const [rendered, setRendered] = useState(false)
  const fallback = <StaticPinwheel design={design} blessing={blessing} />
  return (
    <div className="viewer">
      <div className="model-input"
        role="img"
        aria-label={`香港年宵風車模型，${design.name}，中央紅牌寫著${blessing}`}
        onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0 || !rendered || contextLost) return
          drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, start: angle.current, active: false }
        }}
        onPointerMove={event => {
          const gesture = drag.current
          if (!gesture || gesture.id !== event.pointerId) return
          const dx = event.clientX - gesture.x
          const dy = event.clientY - gesture.y
          if (!gesture.active) {
            if (Math.abs(dx) < 6 || Math.abs(dx) <= Math.abs(dy)) return
            event.currentTarget.setPointerCapture(event.pointerId)
            gesture.active = true
            setDragged(true)
          }
          angle.current = MathUtils.clamp(gesture.start + dx * .012, -1.03, 1.03)
        }}
        onPointerUp={() => { drag.current = null }}
        onPointerCancel={() => { drag.current = null }}
        onPointerLeave={() => { if (!drag.current?.active) drag.current = null }}>
        {(!rendered || !printReady) && !contextLost && <div className="model-poster">{fallback}</div>}
        {contextLost ? fallback : (
          <SceneBoundary fallback={fallback}>
            <Suspense fallback={null}>
              <Canvas camera={{ position: [0, 0, 7.6], fov: 38 }} dpr={[1, 1.75]}
                fallback={fallback} onCreated={({ gl }) => {
                  gl.domElement.addEventListener('webglcontextlost', () => setContextLost(true), { once: true })
                  setRendered(true)
                }}>
                <ambientLight intensity={.86} color="#ffdcdc" />
                <directionalLight position={[1, -3, -2]} intensity={2.1} color="#ffb352" />
                <directionalLight position={[2, 3, 5]} intensity={2.1} color="#ffe4b4" />
                <directionalLight position={[-3, 0, 3]} intensity={.85} color="#fff3ee" />
                <Environment />
                <ShotCamera view={view} still={reducedMotion} shot={shot} />
                {printReady && <Model wind={wind} design={design} blessing={blessing} angle={angle} animate={!reducedMotion} />}
              </Canvas>
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <button className="view-reset" type="button"
        onClick={() => { angle.current = 0; setDragged(false) }}
        hidden={!rendered || contextLost || !dragged} aria-label="重設目前鏡頭的拖曳角度">
        <span aria-hidden="true">↺</span> 重設視角
      </button>
    </div>
  )
}
