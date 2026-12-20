import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { MutableRefObject, ReactNode } from 'react'
import {
  BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Group,
  MathUtils, MeshStandardMaterial, PMREMGenerator, SRGBColorSpace, Vector3,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

import { StaticPinwheel, wheels } from './PinwheelPoster'


const brass = new MeshStandardMaterial({ color: '#eab44c', roughness: .29, metalness: .64 })
const wood = new MeshStandardMaterial({ color: '#a31e1b', roughness: .48, metalness: .25 })
const reds = ['#f42d26', '#a51226', '#e3373b', '#f98142', '#c31130', '#f7bd48']
const golds = ['#ffc456', '#f2a038', '#d93b24', '#ffe68e', '#de682d', '#ffd774']
const foil = [reds, golds].map(colors => colors.map(color => new MeshStandardMaterial({
  color, roughness: .24, metalness: .68, side: DoubleSide, vertexColors: true,
})))

function foldedBlade() {
  const geometry = new BufferGeometry()
  const positions: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const stages = 16
  for (let step = 0; step <= stages; step += 1) {
    const progress = step / stages
    const radius = .045 + .955 * progress
    const angle = .83 * progress - .18 * Math.sin(progress * Math.PI)
    const width = Math.pow(Math.sin(Math.PI * progress), .7) * (.15 + .23 * progress)
    for (let span = 0; span < 3; span += 1) {
      const side = span - 1
      const spread = width * side
      const fold = span === 1 ? .135 * Math.sin(Math.PI * progress) : 0
      positions.push(
        Math.cos(angle) * radius - Math.sin(angle) * spread,
        Math.sin(angle) * radius + Math.cos(angle) * spread,
        .15 * Math.sin(progress * 2.1) - .10 * side * progress + fold,
      )
      const stripe = span === 1 ? 1 : (.55 + .38 * Math.pow(Math.cos(progress * 17 + side * .8), 2))
      colors.push(stripe, stripe, stripe)
    }
    if (step > 0) {
      for (let span = 0; span < 2; span += 1) {
        const index = (step - 1) * 3 + span
        indices.push(index, index + 3, index + 1, index + 1, index + 3, index + 4)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const bladeGeometry = foldedBlade()

function Wheel({ wheel, index, animate }: { wheel: typeof wheels[number]; index: number; animate: boolean }) {
  const wheelRef = useRef<Group>(null)
  useFrame((_, delta) => {
    if (animate && wheelRef.current) {
      wheelRef.current.rotation.z += Math.min(delta, .05) * (index % 2 ? -.44 : .37)
    }
  })
  return (
    <group position={[wheel.x, wheel.y, .25]} scale={wheel.radius} rotation-z={wheel.phase}>
      <group ref={wheelRef}>
        {foil[wheel.tint].map((material, blade) => (
          <mesh key={material.uuid} geometry={bladeGeometry} material={material}
            rotation-z={blade * Math.PI / 3} />
        ))}
        <mesh position-z={.085} material={brass}>
          <sphereGeometry args={[.13, 16, 10]} />
        </mesh>
        <mesh position-z={.179} material={wood}>
          <octahedronGeometry args={[.074]} />
        </mesh>
      </group>
    </group>
  )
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
  context.fillStyle = '#aa2024'
  context.fillRect(0, 0, 512, 512)
  context.strokeStyle = '#f2b64e'
  context.lineWidth = 7
  context.strokeRect(16, 16, 480, 480)
  context.lineWidth = 2
  context.strokeRect(35, 35, 442, 442)
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.font = 'bold 125px "Songti TC", "Noto Serif CJK TC", serif'
  context.fillStyle = '#ffdc81'
  Array.from(blessing).forEach((letter, index) => {
    context.fillText(letter, index < 2 ? 344 : 168, index % 2 ? 335 : 175)
  })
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
    <group position={[0, .87, .13]}>
      <mesh material={brass}>
        <boxGeometry args={[.70, .80, .042]} />
      </mesh>
      <mesh position-z={.024}>
        <planeGeometry args={[.66, .76]} />
        <meshBasicMaterial map={texture} />
      </mesh>
    </group>
  )
}

function makeFlagGeometry() {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, .15, .035, .04, .66, 0], 3))
  geometry.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, .12, .03, 1], 2))
  geometry.computeVertexNormals()
  return geometry
}

const flagGeometry = makeFlagGeometry()

function Flags() {
  const texture = useMemo(() => makePrint(context => {
    context.fillStyle = '#c92329'
    context.fillRect(0, 0, 512, 512)
    context.strokeStyle = '#f4b94f'
    context.lineWidth = 7
    context.beginPath()
    context.moveTo(15, 481)
    context.lineTo(455, 433)
    context.lineTo(28, 44)
    context.closePath()
    context.stroke()
    context.fillStyle = '#ffcf72'
    context.font = 'bold 124px "Songti TC", serif'
    context.fillText('福', 64, 390)
    context.font = '45px serif'
    context.fillText('✦', 173, 379)
    context.fillText('✦', 54, 268)
  }), [])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <>
      {[-1, 1].map(side => (
        <group key={side} position={[side * .44, 1.51, .03]} rotation-z={side * -.56}>
          <Rod from={[0, -.29, 0]} to={[0, .72, 0]} radius={.017} />
          <mesh geometry={flagGeometry} scale-x={side}>
            <meshBasicMaterial map={texture} side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </>
  )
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

function Model({ blessing, angle, animate }: { blessing: string; angle: MutableRefObject<number>; animate: boolean }) {
  const modelRef = useRef<Group>(null)
  useFrame((_, delta) => {
    if (modelRef.current) {
      modelRef.current.rotation.y = animate
        ? MathUtils.damp(modelRef.current.rotation.y, angle.current, 12, delta)
        : angle.current
    }
  })
  return (
    <group ref={modelRef} position-y={.02}>
      <mesh position={[0, -1.02, -.11]} material={wood}>
        <cylinderGeometry args={[.039, .042, 2.74, 10]} />
      </mesh>
      <mesh position={[0, -2.14, -.11]} material={brass}>
        <cylinderGeometry args={[.047, .05, .48, 10]} />
      </mesh>
      <Rod from={[0, 1.65, -.09]} to={[0, -1.87, -.09]} radius={.034} />
      {wheels.filter(wheel => wheel.x !== 0).map(wheel => (
        <Rod key={`${wheel.x}/${wheel.y}`} from={[0, wheel.y * .55 - .15, -.07]}
          to={[wheel.x, wheel.y, .24]} />
      ))}
      {wheels.filter(wheel => wheel.x === 0).map(wheel => (
        <Rod key={wheel.y} from={[0, wheel.y, -.11]} to={[0, wheel.y, .27]} />
      ))}
      <Flags />
      <Plaque blessing={blessing} />
      {wheels.map((wheel, index) => (
        <Wheel key={`${wheel.x}/${wheel.y}`} wheel={wheel} index={index} animate={animate} />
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



export default function Pinwheel({ blessing, reducedMotion }: { blessing: string; reducedMotion: boolean }) {
  const angle = useRef(-.08)
  const drag = useRef<{ id: number; x: number; y: number; start: number; active: boolean } | null>(null)
  const [contextLost, setContextLost] = useState(false)
  const [rendered, setRendered] = useState(false)
  const fallback = <StaticPinwheel blessing={blessing} />
  return (
    <div className="viewer">
      <div className="model-input"
        role="img"
        aria-label={`香港年宵風車模型，中央紅牌寫著${blessing}`}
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
          }
          angle.current = MathUtils.clamp(gesture.start + dx * .012, -1.03, 1.03)
        }}
        onPointerUp={() => { drag.current = null }}
        onPointerCancel={() => { drag.current = null }}
        onPointerLeave={() => { if (!drag.current?.active) drag.current = null }}>
        {!rendered && !contextLost && <div className="model-poster">{fallback}</div>}
        {contextLost ? fallback : (
          <SceneBoundary fallback={fallback}>
            <Suspense fallback={null}>
              <Canvas camera={{ position: [0, 0, 7.6], fov: 38 }} dpr={[1, 1.75]}
                fallback={fallback} onCreated={({ gl }) => {
                  gl.domElement.addEventListener('webglcontextlost', () => setContextLost(true), { once: true })
                  setRendered(true)
                }}>
                <ambientLight intensity={1.05} />
                <directionalLight position={[2, 3, 5]} intensity={3.1} color="#ffe4b4" />
                <directionalLight position={[-3, 0, 3]} intensity={1.3} color="#fff3ee" />
                <Environment />
                <Model blessing={blessing} angle={angle} animate={!reducedMotion} />
              </Canvas>
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      <button className="view-reset" type="button"
        onClick={() => { angle.current = 0 }}
        hidden={!rendered || contextLost} aria-label="回正風車視角">
        <span aria-hidden="true">↺</span> 回正視角
      </button>
    </div>
  )
}
