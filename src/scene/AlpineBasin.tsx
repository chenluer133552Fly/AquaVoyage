import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { boundary, random } from '../game/world'
import { useSession } from '../game/session'
import { swell } from '../game/motion'
import { useRockMaps } from './landmarks/masonry'

// The last navigable contour is the foot of a closed terrain mesh. Ridge
// coordinates, shading detail and normals all stay in the lake's frame.
const seed = random(4322)
const field = Float32Array.from({ length: 256 * 256 }, () => seed() * 2 - 1)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
function noise(x: number, z: number) {
  const u = Math.floor(x),
    v = Math.floor(z)
  let a = x - u,
    b = z - v
  a = a * a * (3 - 2 * a)
  b = b * b * (3 - 2 * b)
  const i = u & 255,
    j = (u + 1) & 255,
    h = (v & 255) << 8,
    k = ((v + 1) & 255) << 8
  return mix(mix(field[h + i], field[h + j], a), mix(field[k + i], field[k + j], a), b)
}
function ridge(x: number, z: number) {
  let f = 0,
    s = 0.64
  for (let i = 0; i < 6; i++) {
    const v = 1 - Math.abs(noise(x, z))
    f += s * v * v
    const u = 1.72 * x - 1.19 * z + 13
    z = 1.19 * x + 1.72 * z - 9
    x = u
    s *= 0.484
  }
  return f
}
function elevation(x: number, z: number, d: number) {
  const u = x + 76 * noise(x * 0.002, z * 0.0018),
    v = z + 65 * noise(x * 0.0016 + 13, z * 0.0017)
  const feet = 0.5 + 0.5 * noise(x * 0.0022 + 4, z * 0.0022)
  const valley = (d + 125 * noise(u * 0.0017, v * 0.0015)) / 2200
  const front = Math.exp(-((valley - 0.145) ** 2) / 0.009)
  const middle = Math.exp(-((valley - 0.41) ** 2) / 0.022)
  const summit = Math.exp(-((valley - 0.81) ** 2) / 0.064)
  const a = ridge(u / 810, v / 778),
    b = ridge(u / 230 + 12, v / 264)
  const rock = 0.39 + 0.43 * a + 0.098 * b
  const north = T.MathUtils.smoothstep(-z + 0.17 * x, -2200, 2300)
  const pass = 0.56 + 0.34 * north + 0.17 * noise(u / 1300, v / 1100)
  const mass =
    front * (112 + 223 * feet) + middle * (384 + 325 * feet) * pass + summit * (836 + 602 * feet) * pass
  const notch = 1 - 0.26 * Math.abs(noise(u * 0.0022, v * 0.0015))
  return -1.2 + Math.min(1, d / 120) * (mass * rock * notch + 27 * b + 10 * a)
}

function relief() {
  const pieces: T.BufferGeometry[] = []
  const sectors = 16,
    cols = 56,
    rows = 96
  for (let s = 0; s < sectors; s++) {
    const g = new T.BufferGeometry()
    const pos = [],
      faces = []
    for (let j = 0; j <= rows; j++) {
      const d = j === 0 ? 0 : 5 + Math.pow(j / rows, 1.33) * 2340
      for (let i = 0; i <= cols; i++) {
        const angle = ((s + i / cols) * Math.PI * 2) / sectors
        const x = (boundary.rx + 4 + d) * Math.cos(angle)
        const z = boundary.z + (boundary.rz + 4 + d) * Math.sin(angle)
        pos.push(x, elevation(x, z, d), z)
        if (j && i) {
          const k = pos.length / 3 - 1
          faces.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1)
        }
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    pieces.push(g)
  }
  // Average normals at the common edges while retaining independent frustum culling.
  const normal = new T.Vector3(),
    other = new T.Vector3()
  pieces.forEach((g, i) => {
    const left = g.getAttribute('normal'),
      right = pieces[(i + 1) % sectors].getAttribute('normal')
    for (let j = 0; j <= rows; j++) {
      const k = j * (cols + 1)
      normal
        .fromBufferAttribute(left, k + cols)
        .add(other.fromBufferAttribute(right, k))
        .normalize()
      left.setXYZ(k + cols, normal.x, normal.y, normal.z)
      right.setXYZ(k, normal.x, normal.y, normal.z)
    }
  })
  return pieces
}

// Seamless multi-scale density field, shared by rock, forest and moving clouds.
function density() {
  const size = 512,
    data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size,
        k = (j * size + i) * 4
      let a = 0,
        b = 0
      for (let n = 4, s = 0.5; n <= 256; n *= 2, s *= 0.61) {
        const x = Math.floor(n * u),
          y = Math.floor(n * v),
          step = 256 / n
        const f = noise(x * step, y * step)
        const l = u * n - x,
          m = v * n - y,
          tx = l * l * (3 - 2 * l),
          ty = m * m * (3 - 2 * m)
        const value = mix(
          mix(f, noise((x + 1) * step, y * step), tx),
          mix(noise(x * step, (y + 1) * step), noise((x + 1) * step, (y + 1) * step), tx),
          ty,
        )
        a += value * s
        b += (1 - Math.abs(value)) * s
      }
      data[k] = T.MathUtils.clamp(126 + a * 139, 0, 255)
      data[k + 1] = T.MathUtils.clamp(b * 189, 0, 255)
      data[k + 2] = seed() * 255
      data[k + 3] = 255
    }
  const tex = new T.DataTexture(data, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

const rockVS = `
varying vec3 point;
varying vec3 slope;
void main(){
  point=position;
  slope=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`
const rockFS = `
uniform sampler2D field;
uniform sampler2D strataMap;
uniform float dusk;
varying vec3 point;
varying vec3 slope;
void main(){
  vec3 n=normalize(slope);
  vec2 p=point.xz+vec2(.27,-.81)*point.y;
  vec3 detail=texture2D(field,p*.0021).rgb;
  vec3 fine=texture2D(field,(p+vec2(.3,.6)*point.y)*.0127).rgb;
  vec2 face=vec2(point.x+point.z*.72,point.y-.22*point.x+.17*point.z);
  float plate=texture2D(strataMap,face*.00172).g;
  float fissure=texture2D(strataMap,face*.0057+detail.r*.15).g;
  float strata=.39*detail.g+.26*fine.g+.35*(plate+fissure);
  float h=point.y+109.*(detail.r-.5)+39.*(fine.r-.5);
  float slopeY=clamp(n.y+.5*(strata-.68),0.,1.);
  float cliff=smoothstep(.48,.79,1.-slopeY+smoothstep(247.,590.,h)*.55);
  vec3 forest=mix(vec3(.016,.052,.035),vec3(.124,.227,.066),detail.r*.73+fine.b*.34);
  vec3 rock=mix(vec3(.066,.074,.096),vec3(.472,.472,.478),pow(strata,2.));
  vec3 albedo=mix(forest,rock,cliff);
  float snow=smoothstep(750.,908.,h+slopeY*138.-detail.r*145.+(fissure-.33)*228.);
  albedo=mix(albedo,vec3(.92,.966,1.),snow*smoothstep(.27,.56,slopeY+.19*(fine.r-.5)));
  vec3 sun=normalize(mix(vec3(.65,.8,.36),vec3(.36,.28,.91),dusk));
  float lit=max(0.,dot(n,sun));
  vec3 ambient=mix(vec3(.28,.39,.58),vec3(.19,.146,.25),dusk);
  vec3 col=albedo*(ambient+mix(vec3(1.,.94,.77),vec3(1.26,.56,.23),dusk)*lit);
  col*=(.48+strata*.61)*(.64+.69*plate+.48*fissure);
  float d=length(cameraPosition-point);
  float haze=1.-exp(-d*.000249*exp(-point.y*.00038));
  vec3 air=mix(vec3(.212,.421,.68),vec3(.456,.183,.14),dusk);
  gl_FragColor=vec4(mix(col,air,haze),1.);
  #include <colorspace_fragment>
}`

// Infinite sky contains only atmosphere, sunlight and wind-driven clouds.
const skyVS = `
varying vec3 ray;
void main(){
  ray=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=clip.xyww;
}`
const skyFS = `
uniform sampler2D field;
uniform float dusk;
uniform float clock;
varying vec3 ray;
void main(){
  vec3 dir=normalize(ray);
  vec3 sun=normalize(mix(vec3(-.51,.41,1.),vec3(-.13,.298,1.),dusk));
  float height=max(dir.y,0.);
  float r=length(dir-sun);
  vec3 day=mix(vec3(.64,.82,1.),vec3(.013,.201,.62),smoothstep(-.025,.46,height));
  day=mix(day,vec3(.007,.079,.33),smoothstep(.47,1.,height));
  vec3 evening=mix(vec3(1.45,.488,.146),vec3(.14,.092,.29),smoothstep(.115,.62,height));
  vec3 col=mix(day,evening,dusk);
  vec2 p=(dir.xz*(890./max(.055,height))+cameraPosition.xz)*.00044;
  p+=clock*vec2(.0018,.00049);
  float broad=texture2D(field,p*.37).r;
  float fine=texture2D(field,p*vec2(1.22,1.97)+clock*.0007).r;
  float body=broad*.65+fine*.35;
  float cloud=smoothstep(.496,.683,body)*smoothstep(.052,.174,height);
  vec3 silver=mix(vec3(.65,.795,.945),vec3(1.12,1.13,1.13),smoothstep(.39,.77,fine));
  col=mix(col,mix(silver,vec3(1.12,.548,.359)*silver,dusk),cloud*.94);
  col+=mix(vec3(1.,.89,.67),vec3(1.,.35,.057),dusk)*(.68*exp(-r*6.8)+1.14*exp(-r*29.));
  col+=vec3(2.1,1.85,1.25)*(1.-smoothstep(.014,.016,r));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`

export function AlpineBasin() {
  const pieces = useMemo(relief, [])
  const [, cliff] = useRockMaps()
  const uniforms = useMemo(
    () => ({
      field: { value: density() },
      strataMap: { value: cliff },
      clock: { value: 0 },
      dusk: { value: 0 },
    }),
    [cliff],
  )
  const rock = useMemo(
    () => new T.ShaderMaterial({ uniforms, vertexShader: rockVS, fragmentShader: rockFS }),
    [uniforms],
  )
  useFrame(() => {
    uniforms.clock.value = swell.time
    uniforms.dusk.value = Number(useSession.getState().dusk)
  }, -4)
  useEffect(
    () => () => {
      pieces.forEach((p) => p.dispose())
      uniforms.field.value.dispose()
      rock.dispose()
    },
    [uniforms, pieces, rock],
  )
  return (
    <>
      <mesh frustumCulled={false} renderOrder={-4}>
        <boxGeometry />
        <shaderMaterial
          side={T.BackSide}
          uniforms={uniforms}
          vertexShader={skyVS}
          fragmentShader={skyFS}
          depthWrite={false}
        />
      </mesh>
      {pieces.map((g, i) => (
        <mesh key={i} geometry={g} material={rock} />
      ))}
    </>
  )
}
