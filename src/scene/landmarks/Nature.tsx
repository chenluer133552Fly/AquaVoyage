import { useMemo, useRef, useEffect } from 'react'
import * as T from 'three'
import { useFrame } from '@react-three/fiber'
import { swell } from '../../game/motion'
import type { Mason } from './stonework'
import { leafMaps } from '../Vegetation'
import { random } from '../../game/world'

const leafPlane = new T.PlaneGeometry().translate(0, 0.5, 0)

export function Orchard({ trees }: { trees: Mason['foliage'] }) {
  const grove = useMemo(() => {
    const rng = random(4932)
    const root = new T.Group(),
      obj = new T.Object3D()
    for (const slim of [false, true]) {
      const subset = trees.filter((t) => t.slim === slim)
      if (!subset.length) continue
      const mat = new T.MeshLambertMaterial({
        map: leafMaps[Number(slim)],
        alphaTest: 0.43,
        side: T.DoubleSide,
      })
      const batch = new T.InstancedMesh(leafPlane, mat, subset.length * 3)
      batch.castShadow = true
      subset.forEach(({ x, y, z, h }, i) => {
        const c = new T.Color(slim ? '#37532f' : '#678f37').lerp(new T.Color('#21432a'), rng() * 0.8)
        for (let k = 0; k < 3; k++) {
          obj.position.set(x, y + (slim ? 0 : h * 0.23), z)
          obj.scale.set(h * (slim ? 0.42 : 1.07), h * (slim ? 1.05 : 0.82), 1)
          obj.rotation.y = (k * Math.PI) / 3 + i
          obj.updateMatrix()
          batch.setMatrixAt(i * 3 + k, obj.matrix)
          batch.setColorAt(i * 3 + k, c)
        }
      })
      root.add(batch)
    }
    return root
  }, [trees])
  useEffect(
    () => () =>
      grove.children.forEach((c) => {
        const tree = c as T.InstancedMesh<T.BufferGeometry, T.Material>
        tree.dispose()
        tree.material.dispose()
      }),
    [grove],
  )
  return <primitive object={grove} />
}

export function Cascade() {
  const shader = useRef<T.ShaderMaterial>(null!)
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useFrame(() => {
    shader.current.uniforms.time.value = swell.time
  }, -3)
  return (
    <mesh position={[0, 20, -5]} rotation-x={-0.55}>
      <planeGeometry args={[12, 46, 20, 18]} />
      <shaderMaterial
        ref={shader}
        uniforms={uniforms}
        transparent
        side={T.DoubleSide}
        vertexShader={`varying vec2 v;
        void main(){
          v=uv;
          vec3 p=position;
          p.z+=sin(uv.x*32.)*.4+sin(uv.y*3.14)*2.7;
          p.x*=1.1-.48*uv.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`}
        fragmentShader={`uniform float time; varying vec2 v;
        void main(){
          float flow=v.y*29.+time*9.;
          float a=sin(v.x*91.+sin(flow*.29))*.25+sin(v.x*233.+flow)*.19;
          float mist=1.-smoothstep(.24,.51,abs(v.x-.5)+a*.19);
          gl_FragColor=vec4(mix(vec3(.27,.56,.65),vec3(.93,1.,1.),.47+a),mist*(.83+a*.4));
          #include <colorspace_fragment>
        }`}
      />
    </mesh>
  )
}
