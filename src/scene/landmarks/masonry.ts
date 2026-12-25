import * as T from 'three'
import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'

// Treat the CC0 scans as detail masks, so the lake's limestone palette stays
// independent of the red sandstone in the source cliff.
const files = ['medieval_wall_02', 'cliff_side'].map(
  (id) => import.meta.env.BASE_URL + 'como/' + id + '.jpg',
)
useLoader.preload(T.TextureLoader, files)
export function useRockMaps() {
  const maps = useLoader(T.TextureLoader, files)
  for (const map of maps) {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
  }
  return maps
}

export function useStoneMaterial() {
  const [wall, cliff] = useRockMaps()
  return useMemo(() => {
    const material = new T.MeshStandardMaterial({ map: wall, vertexColors: true, roughness: 0.89 })
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cliffImage = { value: cliff }
      shader.vertexShader =
        'varying float lakeY;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n lakeY=position.y;',
        )
      shader.fragmentShader =
        'uniform sampler2D cliffImage; varying float lakeY;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
      vec2 meters=vMapUv;
      float kind=floor(meters.y/128.);
      float carved=texture2D(map,meters).g;
      float raw=texture2D(cliffImage,meters*vec2(.53,.78)).g;
      float grain=kind>2.5 ? .14+2.71*raw : kind>1.5 ? .48+1.34*carved :
                  kind>.5 ? clamp(3.34*carved-.23,.32,1.7) : .84+.42*carved;
      diffuseColor.rgb*=grain;
      float waterline=1.-smoothstep(.22,1.07,lakeY+raw*.67);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.31,.44,.37),waterline);
      `,
        )
    }
    return material
  }, [wall, cliff])
}
