import { useMemo, useEffect } from 'react'
import * as T from 'three'
import { useFrame, useLoader } from '@react-three/fiber'
import { swell } from '../../game/motion'
import type { Mason } from './stonework'
import { random } from '../../game/world'

const gardenAtlas = import.meta.env.BASE_URL + 'como/botany.webp'
useLoader.preload(T.TextureLoader, gardenAtlas)
// Bend and intersect the crown cards around a solid trunk. Narrow cypresses
// and open umbrella pines have different silhouettes and canopy heights.
export function Orchard({ trees }: { trees: Mason['foliage'] }) {
  const map = useLoader(T.TextureLoader, gardenAtlas)
  const grove = useMemo(() => {
    map.colorSpace = T.SRGBColorSpace
    const rng = random(4932),
      root = new T.Group(),
      obj = new T.Object3D()
    for (const [kind, left, right] of [
      [0, 3, 679],
      [1, 683, 819],
      [2, 823, 1532],
    ]) {
      const subset = trees.filter((t) => (t.umbrella ? 2 : t.slim ? 1 : 0) === kind)
      if (!subset.length) continue
      const mat = new T.MeshBasicMaterial({ map, alphaTest: 0.43, side: T.DoubleSide })
      const leafPlane = new T.PlaneGeometry(1, 1, 6, 1).translate(0, 0.5, 0)
      const { position, uv } = leafPlane.attributes
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (left + uv.getX(i) * (right - left)) / 1536, 0.01 + 0.988 * uv.getY(i))
        position.setZ(i, position.getX(i) ** 2 * 0.5)
      }
      const batch = new T.InstancedMesh(leafPlane, mat, subset.length * 3)
      batch.castShadow = true
      subset.forEach(({ x, y, z, h }, i) => {
        const c = new T.Color('#f6f9da').lerp(new T.Color('#99c1b0'), rng() * 0.9)
        for (let k = 0; k < 3; k++) {
          obj.position.set(x, y - 0.14, z)
          const w = h * [0.87, 0.188, 1.09][kind]
          obj.scale.set(w, h * (1.014 - rng() * 0.048), w)
          obj.rotation.y = (k * Math.PI) / 3 + i
          obj.updateMatrix()
          batch.setMatrixAt(i * 3 + k, obj.matrix)
          batch.setColorAt(i * 3 + k, c)
        }
      })
      root.add(batch)
    }
    return root
  }, [trees, map])
  useEffect(
    () => () =>
      grove.children.forEach((c) => {
        const t = c as T.InstancedMesh<T.BufferGeometry, T.Material>
        t.geometry.dispose()
        t.material.dispose()
        t.dispose()
      }),
    [grove],
  )
  return <primitive object={grove} />
}

// A curtain breaks on the upper shelf, then spreads through the lower notch.
// Sampling travel time along the fall accelerates the streaks under gravity.
const turbulence = `
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 c=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(c),hash(c+vec2(1,0)),f.x),
             mix(hash(c+vec2(0,1)),hash(c+1.),f.x),f.y);
}`
const fallVertex = `
varying vec2 v;
uniform float time;
void main(){
 v=uv;
 float h=uv.y*41.;
 float sheet=uv.x*2.-1.;
 float plunge=1.-uv.y;
 float shelf=smoothstep(20.,25.,h);
 float x=sheet*(3.5+3.05*plunge)+1.5*sin(h*.15)+.23*sin(17.*sheet+time*2.);
 float z=6.-.58*h-2.*shelf+1.7*sin(h*.31)+.54*sin(15.*sheet+h*.24);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(x,h-.21,z,1.);
}`
const fallFragment = `
uniform float time;
varying vec2 v;
${turbulence}
void main(){
 float drop=sqrt(1.01-v.y);
 vec2 p=vec2(v.x*12.,drop*22.-time*7.9);
 float water=noise(p*vec2(.55,1.6));
 float split=noise(vec2(p.x*.65,v.y*2.));
 float streak=noise(p*vec2(4.,.57)+water*1.42);
 float fine=noise(p*vec2(9.,2.8)+streak);
 float edge=abs(v.x-.5)+.23*(split-.39)+.16*(water-.45);
 float veil=1.-smoothstep(.27,.51,edge);
 float foam=clamp(.39*water+.31*streak+.29*fine+.58*(1.-smoothstep(.0,.18,v.y)),0.,1.);
 vec3 col=mix(vec3(.07,.21,.25),vec3(1.03,1.14,1.22),foam);
 gl_FragColor=vec4(col,veil*(.58+.41*streak));
 #include <colorspace_fragment>
}`

export function Cascade() {
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useFrame(() => {
    uniforms.time.value = swell.time
  }, -3)
  const drops = useMemo(() => {
    const a = new Float32Array(780 * 3),
      rand = random(197)
    for (let i = 0; i < a.length; i++) a[i] = rand()
    return a
  }, [])
  return (
    <group>
      <mesh frustumCulled={false}>
        <planeGeometry args={[1, 1, 48, 35]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={T.DoubleSide}
          vertexShader={fallVertex}
          fragmentShader={fallFragment}
        />
      </mesh>
      <mesh position={[0, 0.13, 6.4]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[22, 19]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          vertexShader={`varying vec2 v;
       void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
          fragmentShader={`varying vec2 v;uniform float time;
       ${turbulence}
       void main(){
        float r=length((v-.5)*vec2(1.,1.4));
        float swirl=noise(v*23.+time*.7);
        float ring=fract(r*9.+.44*swirl-time*.9);
        float a=1.-smoothstep(.15,.47,r+swirl*.089);
        gl_FragColor=vec4(.73,.95,.99,a*(.45+.5*ring)*(.5+swirl));
        #include <colorspace_fragment>
       }`}
        />
      </mesh>
      <points frustumCulled={false} renderOrder={2}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[drops, 3]} />
        </bufferGeometry>
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          vertexShader={`uniform float time; varying float fade;
     void main(){
       float k=fract(position.z+time*(.67+position.y*.5));
       float a=position.x*6.283;
       float shelf=step(.79,position.z);
       vec3 p=vec3(cos(a)*(position.y*4.+k*3.),.28+13.*k*(1.-k)*position.y,2.*sin(a)+6.+k*5.);
       p+=shelf*vec3(-.6,22.,-14.);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       fade=.17*(1.-k);
       gl_PointSize=clamp(1400./-mv.z*(k+.23),1.,54.);
       gl_Position=projectionMatrix*mv;
     }`}
          fragmentShader={`varying float fade;
     void main(){
       gl_FragColor=vec4(.83,.95,1.,fade*(1.-smoothstep(.06,.48,length(gl_PointCoord-.5))));
       #include <colorspace_fragment>
     }`}
        />
      </points>
    </group>
  )
}
