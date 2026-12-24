import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { random } from '../game/world'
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
  vec3 norm = normalize(vec3(n.x,1.,n.y));
  float facing = clamp(dot(norm,view),0.,1.);
  vec3 ray = reflect(-view,norm);
  vec2 uv = projected.xy / projected.w * .5 + .5;
  vec2 warp = vec2(dot(n,vec2(view.z,-view.x)),dot(n,view.xz));
  uv += warp * vec2(.24,.91) * (1.-smoothstep(45.,420.,d)*.89);
  uv.y = clamp(uv.y,.001,.999);
  vec3 reflected = texture2D(image,clamp(uv,.001,.999)).rgb;
  vec3 deep = vec3(.002,.083,.144);
  vec3 aqua = vec3(.009,.282,.334);
  vec3 body = mix(deep,aqua,smoothstep(-.13,.58,facing));
  float fresnel = .21 + .66 * pow(1.-facing,3.);
  vec3 col = mix(body,reflected*vec3(.68,.84,1.),fresnel);
  col *= .88 + .28*smoothstep(-.06,.24,ray.y);
  vec3 sun = normalize(vec3(.52,.39,-1.));
  float l = max(0.,dot(ray,sun));
  col += vec3(1.,.96,.84)*(pow(l,1000.)*3.1 + pow(l,92.)*.086);
  col = mix(col,vec3(.112,.294,.46),smoothstep(210.,1700.,d)*.68);
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`

export function Water() {
  const shader = useRef<THREE.ShaderMaterial>(null!)
  const water = useRef<THREE.Mesh>(null!)
  const mirror = useMemo(() => new THREE.PerspectiveCamera(), [])
  const target = useMemo(() => new THREE.WebGLRenderTarget(640, 360), [])
  const previousPass = useRef(-Infinity)
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      reflection: { value: new THREE.Matrix4() },
      image: { value: target.texture },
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
      uniforms.slopes.value.dispose()
    },
    [target, uniforms],
  )

  useFrame(({ camera, gl, scene }) => {
    shader.current.uniforms.t.value = swell.time
    // The stored matrix belongs to the last image, so the projection remains
    // tied to world coordinates even between reflection passes.
    if (swell.time - previousPass.current < 1 / 30) return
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
