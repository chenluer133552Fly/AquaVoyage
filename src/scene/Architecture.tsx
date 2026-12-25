import { useMemo, useRef, useEffect } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boat } from '../game/simulation'
import type { Point } from '../game/sights'

export type Plot = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  style: number
  yaw: number
  tint: string
}

const kitUrl = import.meta.env.BASE_URL + 'como/lakefront.glb'
useLoader.preload(GLTFLoader, kitUrl)

// The smaller villages share their balcony meshes. Keep only the buildings
// around the player in the instance buffers, grouped by the six GLB styles.
function VillageTrim({ plots, scene }: { plots: Plot[]; scene: T.Group }) {
  const batches = useMemo(() => {
    const obj = new T.Object3D()
    return Array.from(new Set(plots.map((p) => p.style)), (style) => {
      const source = scene.getObjectByName('Trim' + style) as T.Mesh
      const matrices = plots
        .filter((p) => p.style === style)
        .map((p) => {
          obj.position.set(p.x, p.y, p.z)
          obj.rotation.y = p.yaw
          obj.scale.set(p.w, p.h, p.d)
          obj.updateMatrix()
          return obj.matrix.clone()
        })
      const mesh = new T.InstancedMesh(source.geometry, source.material, matrices.length)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.layers.set(1)
      mesh.receiveShadow = true
      return { matrices, mesh }
    })
  }, [plots, scene])
  const last = useRef({ x: Infinity, z: Infinity })
  useEffect(() => () => batches.forEach(({ mesh }) => mesh.dispose()), [batches])
  useFrame(() => {
    if (Math.hypot(boat.x - last.current.x, boat.z - last.current.z) < 12) return
    last.current.x = boat.x
    last.current.z = boat.z
    for (const { matrices, mesh } of batches) {
      mesh.count = 0
      for (const matrix of matrices) {
        const e = matrix.elements
        if ((e[12] - boat.x) ** 2 + (e[14] - boat.z) ** 2 < 190 ** 2)
          mesh.setMatrixAt(mesh.count++, matrix)
      }
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }, -3)
  return batches.map(({ mesh }) => <primitive key={mesh.uuid} object={mesh} />)
}

// One draw per material per neighbourhood. A single distance decision swaps
// facades, leaving the roofline and footprint untouched in the mirror.
export function Architecture({ plots, site }: { plots: Plot[]; site?: Point }) {
  const { scene } = useLoader(GLTFLoader, kitUrl)
  const near = useRef<T.Group>(null!)
  const far = useRef<T.Mesh>(null!)
  const parts = useMemo(() => {
    const transform = new T.Object3D()
    function batch(part: string, selection: Plot[]) {
      const source = scene.getObjectByName(part + 0) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
      const { material } = source
      if (material.map) material.map.anisotropy = 4
      const pieces = selection.map(({ x, y, z, w, h, d, style, yaw, tint }) => {
        const model = scene.getObjectByName(part + style) as T.Mesh
        transform.position.set(x, y, z)
        transform.rotation.y = yaw
        transform.scale.set(w, h, d)
        transform.updateMatrix()
        const geo = model.geometry.clone().applyMatrix4(transform.matrix)
        if (tint !== '#ffffff' && part !== 'Trim') {
          const attr = geo.getAttribute('color')
          const color = new T.Color(tint)
          for (let j = 0; j < attr.count; j++)
            attr.setXYZ(j, attr.getX(j) * color.r, attr.getY(j) * color.g, attr.getZ(j) * color.b)
        }
        return geo
      })
      const geometry = mergeGeometries(pieces)
      pieces.forEach((g) => g.dispose())
      return { geometry, material }
    }
    return {
      base: batch('Far', plots),
      roof: batch('Roof', plots),
      front: site ? batch('Front', plots) : null,
      trim: site ? batch('Trim', plots) : null,
    }
  }, [plots, scene, site])
  useEffect(
    () => () => {
      Object.values(parts).forEach((p) => p?.geometry.dispose())
    },
    [parts],
  )
  useFrame(() => {
    if (!site) return
    const close = Math.hypot(boat.x - site.x, boat.z - site.z) < (near.current.visible ? 290 : 260)
    near.current.visible = close
    far.current.visible = !close
  }, -3)
  return (
    <>
      <mesh ref={far} {...parts.base} castShadow receiveShadow />
      <mesh {...parts.roof} castShadow receiveShadow />
      {!site && <VillageTrim plots={plots} scene={scene} />}
      {parts.front && parts.trim && (
        <group ref={near}>
          <mesh {...parts.front} castShadow receiveShadow />
          <mesh {...parts.trim} receiveShadow onUpdate={(m) => m.layers.set(1)} />
        </group>
      )}
    </>
  )
}
