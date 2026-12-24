import { useEffect, useMemo, useRef } from 'react'
import { useLoader, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { shores, surface, random } from '../game/world'
import { swell } from '../game/motion'
import { undergrowth } from './Vegetation'

const skyVS = `
varying vec3 vRay;
void main() {
  vRay = position;
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position,1.);
  gl_Position = clip.xyww;
}`
const skyFS = `
uniform sampler2D panorama;
uniform float clock;
varying vec3 vRay;
void main(){
  vec3 dir = normalize(vRay);
  float slope = dir.y / max(.001,length(dir.xz));
  float phi = atan(dir.x, -dir.z);
  float u = phi / 1.5707963 + .5;
  float height = 1.+.19*sin(phi*3.)*smoothstep(.49,1.12,abs(phi))+.08*sin(11.*phi)*smoothstep(.61,.82,abs(phi));
  float v = .051 + slope * 1.79 * height;
  // Only the upper sky drifts. The rock silhouettes stay anchored.
  u += sin(clock*.022) * .045 * smoothstep(.71,.98,v);
  float t = abs(fract(u*.5)*2.-1.);
  vec3 col = texture2D(panorama,vec2(1.-t,clamp(v,.051,1.))).rgb;
  col = mix(col,vec3(.012,.175,.51),smoothstep(.85,1.4,v));
  col += vec3(1.,.9,.74)*pow(max(0.,dot(dir,normalize(vec3(.58,.43,-1.)))),16.)*.15;
  gl_FragColor = vec4(col,1.);
  #include <colorspace_fragment>
}`

function terrain() {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const rng = random(973)
  const green = new THREE.Color('#49682f'),
    pine = new THREE.Color('#1c4028')
  for (const s of shores) {
    const count = s.h > 100 ? 90 : 84,
      rows = count / 3
    for (let j = 0; j <= rows + 1; j++) {
      const r = Math.min(1, j / rows)
      const start = pos.length / 3
      for (let k = 0; k < count; k++) {
        const a = (k * Math.PI * 2) / count
        const { x, y, z } = surface(s, a, r)
        pos.push(x, j > rows ? -2 : y + (rng() - 0.5) * (1 - r) * s.h * 0.058, z)
        uv.push(x / 91, z / 91)
        const c =
          j >= rows
            ? new THREE.Color('#998674')
            : green.clone().lerp(pine, rng() * 0.8 + 0.25 * Math.sin(x * 0.08) ** 2)
        colors.push(c.r, c.g, c.b)
        const m = start + k,
          l = start + ((k + 1) % count)
        if (j) indices.push(m - count, l, m, m - count, l - count, l)
      }
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function Mountains() {
  const texture = useLoader(THREE.TextureLoader, `${import.meta.env.BASE_URL}alps.png`)
  texture.colorSpace = THREE.SRGBColorSpace
  const uniforms = useMemo(() => ({ panorama: { value: texture }, clock: { value: 0 } }), [texture])
  const geo = useMemo(terrain, [])
  const brush = useMemo(undergrowth, [])
  useEffect(() => () => brush.dispose(), [brush])
  const shader = useRef<THREE.ShaderMaterial>(null!)
  useFrame(() => {
    shader.current.uniforms.clock.value = swell.time
  }, -4)
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-3}>
        <boxGeometry />
        <shaderMaterial
          ref={shader}
          side={THREE.BackSide}
          uniforms={uniforms}
          vertexShader={skyVS}
          fragmentShader={skyFS}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={geo}>
        <meshLambertMaterial map={brush} vertexColors flatShading />
      </mesh>
    </>
  )
}
