import * as T from 'three'
import { random } from '../../game/world'

// Tile in metres, with projections along the dominant face axis. Each third
// of the atlas wraps on its own, so even long retaining walls keep their scale.
export function masonry() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 1536
  const ctx = canvas.getContext('2d')!
  const rng = random(5011)
  ctx.fillStyle = '#fafafa'
  ctx.fillRect(0, 0, 512, 1536)
  for (let layer = 1; layer <= 2; layer++) {
    const h = layer === 1 ? 32 : 16
    for (let y = 0; y < 512; y += h) {
      let x = -rng() * 52
      while (x < 512) {
        const w = layer === 1 ? 34 + rng() * 72 : 12
        const v = 0.65 + rng() * 0.34
        ctx.fillStyle = 'rgba(0,0,0,' + (1 - v) + ')'
        ctx.fillRect(x, 512 * layer + y, w - 1, h - 2)
        ctx.fillStyle = 'rgba(0,0,0,.31)'
        ctx.fillRect(x, 512 * layer + y, w - 1, 2)
        x += w
      }
    }
  }
  const data = ctx.getImageData(0, 0, 512, 1536)
  for (let i = 0; i < data.data.length; i += 4) {
    const v = data.data[i] - rng() * 26
    data.data[i] = data.data[i + 1] = data.data[i + 2] = v
  }
  ctx.putImageData(data, 0, 0)
  const tex = new T.CanvasTexture(canvas)
  tex.flipY = false
  tex.wrapS = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function stoneMaterial(texture: T.Texture) {
  const material = new T.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: 0.95 })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 meters = vMapUv;
      float tile = floor(meters.y / 128.);
      vec2 atlasUv = vec2(meters.x,(tile+.005+.99*fract(meters.y))/3.);
      vec2 grad = meters * vec2(1.,.33);
      diffuseColor.rgb *= textureGrad(map,atlasUv,dFdx(grad),dFdy(grad)).rgb;
    `,
    )
  }
  return material
}
