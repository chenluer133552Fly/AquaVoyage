import { useSession } from '../game/session'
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
uniform float dusk;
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
  // Thin wind-driven cloud wisps above the band of the panorama.
  vec2 air=dir.xz/max(.12,dir.y);
  vec2 a=vec2(air.x*.38+clock*.004,air.y*.58);
  vec3 cloud=texture2D(panorama,vec2(.5+.49*sin(a.x),.92+.077*sin(a.y+sin(a.x)))).rgb;
  col+=vec3(.19,.18,.15)*smoothstep(.45,.92,cloud.r)*smoothstep(.94,1.6,v);
  if(dusk>.01){
    float lum=dot(col,vec3(.26,.61,.13));
    float elevation=smoothstep(.10,.64,dir.y);
    float sun=length(dir-normalize(vec3(.13,.215,-1.)));
    vec3 amber=mix(vec3(1.32,.42,.121),vec3(.32,.22,.53),elevation);
    vec3 rose=mix(vec3(.094,.074,.135),vec3(.13,.11,.36),elevation);
    float skyMask=smoothstep(.38,.69,col.b+col.g*.31)*smoothstep(.08,.24,dir.y);
    vec3 duskLand=col*vec3(.56,.24,.23)+lum*vec3(.34,.13,.085);
    vec3 skyColor=mix(rose,amber,smoothstep(.08,.83,lum+.24*(1.-elevation)))+vec3(.36,.087,.014)*lum;
    col=mix(duskLand,skyColor,skyMask);
    col+=vec3(1.,.31,.035)*exp(-sun*7.8)*.92;
    col+=vec3(1.,.83,.45)*((1.-smoothstep(.016,.017,sun))*2.2+exp(-sun*31.)*.55);
  }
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
    const count = s.h > 100 ? 144 : 84,
      rows = count / 3
    for (let j = 0; j <= rows + 1; j++) {
      const r = Math.min(1, j / rows)
      const start = pos.length / 3
      for (let k = 0; k < count; k++) {
        const a = (k * Math.PI * 2) / count
        const { x, y, z } = surface(s, a, r)
        const ridge =
          s.h > 100
            ? Math.pow(Math.abs(Math.sin(x * 0.027 + Math.sin(z * 0.035) * 1.45)), 1.7) * 0.095 +
              0.039 * Math.sin(x * 0.13 + z * 0.07)
            : 0
        pos.push(x, j > rows ? -2 : y + (1 - r) * s.h * (ridge + (rng() - 0.5) * 0.057), z)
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
  const rock = new THREE.Color('#a69b8c'),
    cliffs = new THREE.Color('#68675c')
  const normal = geo.getAttribute('normal'),
    color = geo.getAttribute('color')
  const temp = new THREE.Color()
  for (let i = 0; i < normal.count; i++) {
    const altitude = pos[i * 3 + 1]
    if (altitude < 3) continue
    const steep = 1 - Math.max(0, normal.getY(i))
    const weight = THREE.MathUtils.smoothstep(steep + altitude * 0.0009, 0.32, 0.69)
    temp.fromBufferAttribute(color, i).lerp(i % 4 ? rock : cliffs, weight)
    color.setXYZ(i, temp.r, temp.g, temp.b)
  }
  return geo
}

export function Mountains() {
  const texture = useLoader(THREE.TextureLoader, `${import.meta.env.BASE_URL}alps.png`)
  texture.colorSpace = THREE.SRGBColorSpace
  const uniforms = useMemo(
    () => ({ panorama: { value: texture }, clock: { value: 0 }, dusk: { value: 0 } }),
    [texture],
  )
  const geo = useMemo(terrain, [])
  const brush = useMemo(undergrowth, [])
  useEffect(() => () => brush.dispose(), [brush])
  const shader = useRef<THREE.ShaderMaterial>(null!)
  useFrame(() => {
    shader.current.uniforms.clock.value = swell.time
    shader.current.uniforms.dusk.value = Number(useSession.getState().dusk)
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
      <mesh geometry={geo} castShadow receiveShadow>
        <meshLambertMaterial map={brush} vertexColors />
      </mesh>
    </>
  )
}
