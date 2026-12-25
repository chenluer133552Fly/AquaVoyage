import { useSession } from '../game/session'
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { random, shores } from '../game/world'
import { swell } from '../game/motion'

// Periodic wave slopes. Reuse the same mipmapped field at different scales,
// speeds and angles instead of evaluating a noise loop per fragment.
function ripples() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  const rand = random(94278)
  const waves = Array.from({ length: 52 }, (_, i) => {
    const k = 3 + i * 0.49,
      a = rand() * 2 * Math.PI
    const x = Math.round(k * Math.cos(a)),
      y = Math.round(k * Math.sin(a))
    return { x, y, phase: rand() * 6.28, scale: 21 / (k * Math.sqrt(k / 4)) }
  })
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let dx = 0,
        dy = 0
      for (const w of waves) {
        const d = Math.sin(((w.x * x + w.y * y) * 2 * Math.PI) / size + w.phase) * w.scale
        dx += d * w.x
        dy += d * w.y
      }
      const i = (y * size + x) * 4
      data[i] = THREE.MathUtils.clamp(128 + dx, 0, 255)
      data[i + 1] = THREE.MathUtils.clamp(128 + dy, 0, 255)
      data[i + 3] = 255
    }
  const tex = new THREE.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Approximate lake-bed depth once from the same shore ellipses used by navigation.
// Store only the first 85 metres. Filtering gives smooth shallows without
// having to evaluate every headland at every pixel in both render passes.
function bathymetry() {
  const size = 768,
    data = new Uint8Array(size * size).fill(255)
  for (const s of shores) {
    const radius = Math.min(s.rx, s.rz),
      k = 1 + 85 / radius
    const left = Math.max(0, Math.floor(((s.x - s.rx * k + 2048) * size) / 4096))
    const right = Math.min(size, Math.ceil(((s.x + s.rx * k + 2048) * size) / 4096))
    const top = Math.max(0, Math.floor(((s.z - s.rz * k + 2368) * size) / 4096))
    const bottom = Math.min(size, Math.ceil(((s.z + s.rz * k + 2368) * size) / 4096))
    for (let j = top; j < bottom; j++)
      for (let i = left; i < right; i++) {
        const u = (((i + 0.5) * 4096) / size - 2048 - s.x) / s.rx
        const v = (((j + 0.5) * 4096) / size - 2368 - s.z) / s.rz
        const d = Math.max(0, (Math.sqrt(u * u + v * v) - 1) * radius)
        data[j * size + i] = Math.min(data[j * size + i], d * 3)
      }
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RedFormat)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

const vertex = `
uniform float t;
uniform mat4 reflection;
varying vec3 world;
varying vec4 projected;
void main(){
  world = (modelMatrix * vec4(position,1.)).xyz;
  projected = reflection * vec4(world,1.);
  float d = length(cameraPosition.xz-world.xz);
  world.y += (sin(dot(world.xz,vec2(.7,1.4))+t*1.8)*.036 +
    sin(dot(world.xz,vec2(2.5,-.8))+t*2.2)*.016) * (1.-smoothstep(20.,65.,d));
  gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
}`
const fragment = `
uniform float t;
uniform float dusk;
uniform sampler2D bed;
uniform sampler2D slopes;
uniform sampler2D image;
varying vec3 world;
varying vec4 projected;
vec2 wave(vec2 p){return texture2D(slopes,p).rg-.5;}
void main(){
  vec3 view = cameraPosition - world;
  float d = length(view);
  view /= d;
  vec2 p = world.xz;
  vec2 n = wave(p*vec2(.056,.081)+t*vec2(.012,.032))*.35
    + wave(p*vec2(.125,.21)-t*vec2(.023,.046))*.24
    + wave(p.yx*vec2(.41,.29)+t*vec2(.048,-.023)).yx*.15
    + wave(p*vec2(.61,1.08)-t*vec2(.081,.081))*.093;
  float depth = texture2D(bed,(p+vec2(2048.,2368.))/4096.).r;
  float shallow=1.-smoothstep(.02,.76,depth);
  float cove=1.-smoothstep(54.,165.,length(world.xz-vec2(145.,-193.)));
  float garden=1.-smoothstep(60.,175.,length(world.xz-vec2(-225.,266.)));
  n*=1.-cove*.36-garden*.18;
  n+=vec2(.009,.018)*cos(dot(p,vec2(.7,1.4))+t*1.8)+.013*vec2(1.,-.32)*cos(dot(p,vec2(2.5,-.8))+t*2.2);
  n+=shallow*.061*wave(p*.32+t*vec2(.043,.037));
  vec3 norm = normalize(vec3(n.x,1.,n.y));
  float facing = clamp(dot(norm,view),0.,1.);
  vec3 ray = reflect(-view,norm);
  vec2 uv = projected.xy / projected.w * .5 + .5;
  vec2 warp = vec2(dot(n,vec2(view.z,-view.x)),dot(n,view.xz));
  uv += warp * vec2(.24,.91) * (1.-smoothstep(45.,420.,d)*.89);
  uv.y = clamp(uv.y,.001,.999);
  vec3 reflected = texture2D(image,clamp(uv,.001,.999)).rgb;
  vec3 deep = vec3(.002,.052,.129);
  vec3 aqua = vec3(.006,.196,.32);
  vec3 body = mix(deep,aqua,smoothstep(-.13,.58,facing));
  vec3 bank=mix(vec3(.016,.29,.284),vec3(.004,.109,.189),cove);
  bank=mix(bank,vec3(.02,.252,.194),garden);
  body=mix(body,bank*(.76+.64*norm.z),shallow*.84);
  float fresnel = .165 + .72 * pow(1.-facing,3.4);
  fresnel*=1.-.18*shallow;
  vec3 col = mix(body,reflected*vec3(.68,.84,1.),fresnel);
  col *= .88 + .28*smoothstep(-.06,.24,ray.y);
  if(dusk>.5){
    col=mix(body*vec3(.49,.25,.35),reflected*vec3(1.,.87,.89),fresnel);
    col+=vec3(.23,.061,.021)*pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.13,1.)))),52.);
  }
  vec3 sun = normalize(mix(vec3(-.51,.41,1.),vec3(-.13,.298,1.),dusk));
  float l = max(0.,dot(ray,sun));
  col += mix(vec3(1.,.96,.84),vec3(1.,.47,.12),dusk)*(pow(l,1370.)*4.65 + pow(l,219.)*.31);
  col = mix(col,mix(vec3(.112,.294,.46),vec3(.34,.137,.093),dusk),smoothstep(210.,1700.,d)*.68);
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`

export function Water() {
  const shader = useRef<THREE.ShaderMaterial>(null!)
  const water = useRef<THREE.Mesh>(null!)
  const mirror = useMemo(() => new THREE.PerspectiveCamera(), [])
  const target = useMemo(() => new THREE.WebGLRenderTarget(640, 360), [])
  const lastJourney = useRef(-1)
  const cadence = useRef(1 / 30)
  const timing = useRef({ frames: 0, seconds: 0 })
  const clip = useMemo(() => new THREE.Plane(), [])
  const coefficients = useMemo(() => new THREE.Vector4(), [])
  const opposite = useMemo(() => new THREE.Vector4(), [])
  const previousPass = useRef(-Infinity)
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      dusk: { value: 0 },
      reflection: { value: new THREE.Matrix4() },
      image: { value: target.texture },
      bed: { value: bathymetry() },
      slopes: { value: ripples() },
    }),
    [target],
  )
  const plane = useMemo(() => {
    // Radial tessellation reserves most vertices for the first 20 m.
    const geo = new THREE.RingGeometry(0.01, 3500, 96, 72)
    const attr = geo.getAttribute('position')
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i),
        y = attr.getY(i)
      const r = Math.hypot(x, y)
      const radius = Math.exp((r / 3500) * Math.log(3501)) - 0.99
      attr.setXYZ(i, (x / r) * radius, (y / r) * radius, 0)
    }
    return geo.rotateX(-Math.PI / 2)
  }, [])
  useEffect(
    () => () => {
      target.dispose()
      uniforms.bed.value.dispose()
      uniforms.slopes.value.dispose()
    },
    [target, uniforms],
  )

  useFrame(({ camera, gl, scene, viewport, setDpr }, dt) => {
    // Adapt only after sustained load. Exclude tab suspension and initial shader compilation.
    const sample = timing.current
    if (dt > 0 && dt < 0.15) {
      sample.seconds += dt
      sample.frames++
      if (sample.seconds > 3) {
        const hz = sample.frames / sample.seconds
        if (hz < 34 && cadence.current < 0.05) {
          cadence.current = 1 / 16
          target.setSize(448, 252)
          setDpr(Math.min(viewport.initialDpr, 1))
        } else if (hz > 55 && cadence.current > 0.05) {
          cadence.current = 1 / 30
          target.setSize(640, 360)
          setDpr(Math.min(viewport.initialDpr, 1.5))
        }
        sample.frames = sample.seconds = 0
      }
    }
    shader.current.uniforms.t.value = swell.time
    shader.current.uniforms.dusk.value = Number(useSession.getState().dusk)
    // The stored matrix belongs to the last image, so the projection remains
    // tied to world coordinates even between reflection passes.
    const id = useSession.getState().journey
    if (id === lastJourney.current && swell.time - previousPass.current < cadence.current) return
    lastJourney.current = id
    previousPass.current = swell.time
    camera.updateWorldMatrix(true, false)
    camera.getWorldPosition(mirror.position)
    water.current.position.set(mirror.position.x, 0, mirror.position.z)
    mirror.position.y *= -1
    camera.getWorldQuaternion(mirror.quaternion)
    mirror.quaternion.x *= -1
    mirror.quaternion.z *= -1
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.updateMatrixWorld()
    // Oblique near plane: discard submerged walls and hulls in the mirror.
    clip.setComponents(0, 1, 0, 0.055).applyMatrix4(mirror.matrixWorldInverse)
    const n = clip.normal,
      e = mirror.projectionMatrix.elements
    coefficients.set(n.x, n.y, n.z, clip.constant)
    opposite.set((Math.sign(n.x) + e[8]) / e[0], (Math.sign(n.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
    coefficients.multiplyScalar(2 / coefficients.dot(opposite))
    e[2] = coefficients.x
    e[6] = coefficients.y
    e[10] = coefficients.z + 1
    e[14] = coefficients.w
    shader.current.uniforms.reflection.value.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    )
    const previous = gl.getRenderTarget()
    water.current.visible = false
    gl.setRenderTarget(target)
    gl.render(scene, mirror)
    gl.setRenderTarget(previous)
    water.current.visible = true
  }, -1)

  return (
    <mesh ref={water} geometry={plane} frustumCulled={false}>
      <shaderMaterial ref={shader} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
  )
}
