import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { shores, surface, random } from '../game/world'
import { undergrowth } from './Vegetation'
import { AlpineBasin } from './AlpineBasin'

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
  const rock = new THREE.Color('#888379'),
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
  const geo = useMemo(terrain, [])
  const brush = useMemo(undergrowth, [])
  useEffect(() => () => brush.dispose(), [brush])
  return (
    <>
      <AlpineBasin />
      <mesh geometry={geo} castShadow receiveShadow>
        <meshLambertMaterial map={brush} vertexColors />
      </mesh>
    </>
  )
}
