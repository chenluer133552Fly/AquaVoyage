import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { boat } from '../game/simulation'
import { useSession } from '../game/session'
import { random } from '../game/world'

const count = 1900
function trail() {
  const geometry = new THREE.BufferGeometry()
  const position = new THREE.BufferAttribute(new Float32Array(3 * count), 3).setUsage(
    THREE.DynamicDrawUsage,
  )
  const info = new THREE.BufferAttribute(new Float32Array(2 * count), 2).setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', position)
  geometry.setAttribute('info', info)
  const pool = Array.from({ length: count }, () => ({
    life: 0,
    limit: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    jump: 0,
    size: 0,
  }))
  const rand = random(6022)
  let current = 0,
    births = 0,
    journey = 0,
    lastX = boat.x,
    lastZ = boat.z
  function update(dt: number) {
    const game = useSession.getState()
    if (game.journey !== journey) {
      for (const p of pool) p.life = 0
      info.array.fill(0)
      info.needsUpdate = true
      journey = game.journey
      lastX = boat.x
      lastZ = boat.z
      births = 0
    }
    if (game.phase !== 'running') return
    const sin = Math.sin(boat.heading),
      cos = Math.cos(boat.heading),
      speed = Math.abs(boat.speed)
    // Emit along the travelled segment to keep the foam continuous on slower GPUs.
    const distance = Math.hypot(boat.x - lastX, boat.z - lastZ)
    births += Math.min(distance, 14) * Math.min(92, 1360 / Math.max(1, speed)) * Math.min(1, speed * 0.6)
    const total = births
    while (births >= 1) {
      births--
      const p = pool[current]
      current = (current + 1) % count
      const sign = rand() < 0.5 ? -1 : 1
      const splash = rand() < 0.4
      const bow = splash && speed > 6 && boat.speed > 0 && rand() < 0.52
      const side = sign * (bow ? 1.19 : splash ? 1.04 : rand() * 0.97)
      const back = bow
        ? -1.55 - rand() * 0.68
        : (splash ? 1.8 * rand() : 2.35 + rand() * 0.52) * (boat.speed > 0 ? 1 : -1)
      const out = sign * (bow ? 0.65 + rand() * 2.6 : 0.24 + rand() * 1.5) * Math.min(speed / 6, 1)
      p.x = boat.x + side * cos + back * sin + (bow ? 0 : ((lastX - boat.x) * births) / total)
      p.z = boat.z - side * sin + back * cos + (bow ? 0 : ((lastZ - boat.z) * births) / total)
      p.vx = out * cos + (bow ? 0 : boat.speed * 0.14 * sin)
      p.vz = -out * sin + (bow ? 0 : boat.speed * 0.14 * cos)
      p.jump = splash ? rand() * Math.min(3.6, speed * 0.36) : 0
      if (bow) {
        p.jump = 1.3 + Math.min(3.9, speed * 0.145) * rand()
        p.y = 0.18 + rand() * Math.min(0.78, speed * 0.028)
      } else p.y = 0
      p.life = p.limit = splash ? 0.55 + rand() * 0.55 : 1.7 + rand() * 2.65
      p.size = splash ? 0.02 + rand() * 0.048 : 0.23 + rand() * 0.61
    }
    lastX = boat.x
    lastZ = boat.z
    for (let i = 0; i < count; i++) {
      const p = pool[i]
      if (p.life <= 0) continue
      p.life -= dt
      const a = p.limit - p.life
      const rise = Math.max(0, p.jump * a - 4.9 * a * a)
      p.x += p.vx * dt
      p.z += p.vz * dt
      position.setXYZ(i, p.x, 0.039 + rise + p.y * Math.max(0, 1 - a * 3), p.z)
      info.setXY(i, p.size * (1 + 0.32 * a), Math.max(0, p.life / p.limit) * (p.jump ? 0.86 : 0.48))
    }
    position.needsUpdate = info.needsUpdate = true
  }
  return { geometry, update, uniforms: { px: { value: 1 } } }
}

export function Wake() {
  const foam = useMemo(trail, [])
  const shader = useRef<THREE.ShaderMaterial>(null!)
  useFrame(({ gl, size }, dt) => {
    shader.current.uniforms.px.value = size.height * gl.getPixelRatio()
    foam.update(Math.min(dt, 0.1))
  }, -3)
  return (
    <points geometry={foam.geometry} frustumCulled={false} onUpdate={(obj) => obj.layers.set(1)}>
      <shaderMaterial
        depthWrite={false}
        transparent
        uniforms={foam.uniforms}
        ref={shader}
        vertexShader={`attribute vec2 info; uniform float px; varying float a;
        void main() {
          vec4 mv = modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(px*info.x/max(-mv.z,.1),1.,80.);
          a=info.y;
        }`}
        fragmentShader={`varying float a;
        void main(){
          vec2 uv=gl_PointCoord-.5;
          uv.y*=a>.49 ? 1. : 3.4;
          float r=length(uv);
          float f=fract(sin(dot(floor(uv*39.),vec2(71.3,53.4)))*4581.);
          gl_FragColor=vec4(.87,.97,1.,a*(1.-smoothstep(.16,.5,r))*(.4+f));
        }`}
      />
    </points>
  )
}
