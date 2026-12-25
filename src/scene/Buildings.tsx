import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { reserved } from '../game/sights'
import { random, shores, surface } from '../game/world'
import { Architecture } from './Architecture'
import { hamlets, promenades } from './hamlets'
import { useRockMaps, useStoneMaterial } from './landmarks/masonry'
import { Mason, cream, shale } from './landmarks/stonework'
import { Orchard } from './landmarks/Nature'

// Follow each street's tangent. Step the foundations into the hillside and
// carry the waterfront row down to the water with a stone retaining wall.
function streets() {
  const small = new Mason()
  const m = new Mason(small)
  hamlets.forEach((p, i) => {
    const { x, y, z, w, d, yaw } = p
    const along = Math.sin(yaw),
      across = Math.cos(yaw)
    const edge = promenades.has(p)
    const h = edge ? y + 2 : Math.min(y + 2, 11)
    const extension = edge ? 5 : 0
    const u = x + along * extension * 0.5,
      v = z + across * extension * 0.5
    m.box(shale, u, y - h * 0.5, v, w + 0.35, h, d + extension, yaw)
    if (!edge) return
    m.box('#d7c7ab', u, y - 0.14, v, w + 0.52, 0.29, d + extension + 0.32, yaw)
    const dx = x + along * (d * 0.5 + 3.05),
      dz = z + across * (d * 0.5 + 3.05)
    if (i % 3 !== 1) {
      m.tree(dx - across * w * 0.32, y, dz + along * w * 0.32, 5.7 + m.rand() * 3, i % 5 === 0)
    } else {
      m.cylinder('#34423c', dx, y + 1.84, dz, 0.16, 3.7)
      m.round(cream, dx, y + 3.95, dz, 0.68, 0.79)
      m.spire('#36433d', dx, y + 4.46, dz, 0.81, 0.42)
    }
    if (i % 4 === 0) {
      for (let k = -4; k <= 4; k++) {
        const col = k % 2 ? cream : i % 8 ? '#286550' : '#b3422c'
        m.box(
          col,
          x + along * (d * 0.5 + 1.15) + across * k * 0.65,
          y + 3.1,
          z + across * (d * 0.5 + 1.15) - along * k * 0.65,
          0.66,
          0.16,
          2.7,
          yaw,
          0.28,
        )
      }
    }
  })
  return { walls: m.finish(), details: small.finish(), trees: m.foliage }
}

// The exposed waterline is broken up into outcrops and shingle. They project
// less than the clearance used by navigation. Quays have their own masonry.
function rockShelf(texture: T.Texture) {
  const rng = random(219)
  const entries: T.Matrix4[] = [],
    colors: T.Color[] = []
  const obj = new T.Object3D()
  for (const s of shores) {
    const count = Math.round((s.rx + s.rz) * 0.89)
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count
      const { x, y, z } = surface(s, a, 1)
      if (reserved(x, z, -7)) continue
      const band = (Math.sin(x * 0.03 + Math.cos(z * 0.07)) + Math.sin(z * 0.031)) * 0.25 + 0.5
      const size = 0.77 + band * rng() * (s.h > 100 ? 4.9 : 3.1)
      obj.position.set(x, y * 0.27, z)
      obj.scale.set(3.5 + rng() * 4, size, 1.1 + size * 0.53)
      obj.rotation.set(
        rng() * 0.47,
        Math.PI * 0.5 - a + (rng() - 0.5) * 0.52,
        (rng() - 0.6) * 0.35,
        'YXZ',
      )
      obj.updateMatrix()
      entries.push(obj.matrix.clone())
      colors.push(new T.Color('#736d5d').lerp(new T.Color('#b2a492'), rng()))
    }
  }
  const geo = new T.DodecahedronGeometry(0.61)
  const mat = new T.MeshLambertMaterial({ map: texture })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 ledge;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n ledge=(instanceMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 ledge;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 st=vec2(ledge.x+.78*ledge.z,ledge.y+ledge.z*.3-.22*ledge.x);
      float mineral=texture2D(map,st*.31).g;
      diffuseColor.rgb*=mineral*3.41*mix(vec3(.27,.44,.41),vec3(1.),smoothstep(.12,1.2,ledge.y+mineral*.73));
    `,
      )
  }
  const rocks = new T.InstancedMesh(geo, mat, entries.length)
  entries.forEach((matrix, i) => {
    rocks.setMatrixAt(i, matrix)
    rocks.setColorAt(i, colors[i])
  })
  rocks.receiveShadow = true
  return rocks
}
export function Buildings() {
  const [, cliff] = useRockMaps()
  const material = useStoneMaterial()
  const { walls, details, trees } = useMemo(streets, [])
  const rocks = useMemo(() => rockShelf(cliff), [cliff])
  useEffect(
    () => () => {
      rocks.geometry.dispose()
      rocks.material.dispose()
      rocks.dispose()
      walls.dispose()
      details.dispose()
      material.dispose()
    },
    [rocks, walls, details, material],
  )
  return (
    <>
      <Architecture plots={hamlets} />
      <mesh geometry={walls} material={material} receiveShadow />
      <mesh geometry={details} receiveShadow onUpdate={(mesh) => mesh.layers.set(1)}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <Orchard trees={trees} />
      <primitive object={rocks} />
    </>
  )
}
