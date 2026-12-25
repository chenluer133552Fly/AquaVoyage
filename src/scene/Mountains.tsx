import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { shores, surface, random, shoreSegments } from '../game/world'
import { useLoader } from '@react-three/fiber'
import { useRockMaps } from './landmarks/masonry'
import { AlpineBasin } from './AlpineBasin'
const woodland = import.meta.env.BASE_URL + 'como/forest.webp'
useLoader.preload(THREE.TextureLoader, woodland)

function terrain() {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const rng = random(973)
  const green = new THREE.Color('#5f843e'),
    pine = new THREE.Color('#234e33')
  for (const s of shores) {
    const count = shoreSegments(s),
      rows = count / 3
    for (let j = 0; j <= rows + 1; j++) {
      const r = Math.min(1, j / rows)
      const start = pos.length / 3
      for (let k = 0; k < count; k++) {
        const a = (k * Math.PI * 2) / count
        const { x, y, z } = surface(s, a, r)
        pos.push(x, j > rows ? -2 : y, z)
        uv.push((x + y * 0.59) / 172, (z + y * 0.55) / 172)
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
  const brush = useLoader(THREE.TextureLoader, woodland)
  brush.colorSpace = THREE.SRGBColorSpace
  brush.wrapS = brush.wrapT = THREE.RepeatWrapping
  brush.anisotropy = 4
  const [, cliff] = useRockMaps()
  const terrainMaterial = useMemo(() => {
    const m = new THREE.MeshLambertMaterial({ map: brush, vertexColors: true })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.cliff = { value: cliff }
      shader.vertexShader =
        'varying vec3 ground; varying vec3 upSlope;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n ground=position; upSlope=normal;',
        )
      shader.fragmentShader =
        'uniform sampler2D cliff; varying vec3 ground; varying vec3 upSlope;\n' +
        shader.fragmentShader.replace('#include <map_fragment>', '').replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec3 n=normalize(upSlope);
        vec2 st=vec2(ground.x+ground.z*.77,ground.y+.24*ground.z-.12*ground.x);
        float coarse=texture2D(cliff,st*.011).g;
        float grain=texture2D(cliff,st*.039+coarse*.05).g;
        vec3 forest=texture2D(map,vMapUv+vec2(.029,.017)*coarse).rgb;
        vec3 grove=texture2D(map,ground.xz*.00217+vec2(.3,.2)).rgb;
        float scree=smoothstep(.31,.79,1.-n.y+.72*(coarse-.28)+.09*smoothstep(60.,210.,ground.y));
        scree*=smoothstep(.06,.23,coarse+.085*grain)+.06;
        scree=min(scree,.78);
        float shade=clamp(1.7*coarse+grain*1.69-.12,.15,1.79);
        vec3 forestColor=forest*vec3(1.07,.93,1.36)*(.68+1.65*grove.g);
        vec3 meadow=mix(diffuseColor.rgb*.57,forestColor,.79);
        vec3 stone=vec3(.242,.238,.213)*shade;
        diffuseColor.rgb=mix(mix(diffuseColor.rgb*.76,meadow,smoothstep(.63,3.35,ground.y)),stone,scree);
      `,
        )
    }
    return m
  }, [cliff, brush])
  useEffect(() => () => terrainMaterial.dispose(), [terrainMaterial])
  return (
    <>
      <AlpineBasin />
      <mesh geometry={geo} material={terrainMaterial} castShadow receiveShadow />
    </>
  )
}
