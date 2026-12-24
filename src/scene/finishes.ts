import * as THREE from 'three'
import { random } from '../game/world'

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')!
}

export function varnish() {
  const ctx = canvas(1024, 1024)
  const rand = random(722)
  for (let plank = 0; plank < 16; plank++) {
    const x = plank * 64
    ctx.fillStyle = `hsl(${18 + rand() * 6},64%,${31 + rand() * 10}%)`
    ctx.fillRect(x, 0, 64, 1024)
    for (let j = 0; j < 450; j++) {
      const a = x + rand() * 64,
        b = rand() * 1500 - 500
      ctx.beginPath()
      ctx.lineWidth = 0.3 + rand() ** 4 * 2.5
      ctx.strokeStyle = rand() < 0.55 ? 'rgba(68,21,6,.14)' : 'rgba(255,174,88,.12)'
      ctx.moveTo(a, b)
      ctx.bezierCurveTo(a + rand() * 7, b + 150, a - 4, b + 340, a + 2, b + 500)
      ctx.stroke()
    }
    ctx.fillStyle = '#4e2216'
    ctx.fillRect(x, 0, 4, 1024)
    ctx.fillStyle = '#f3d598'
    ctx.fillRect(x + 1, 0, 2.7, 1024)
  }
  const tex = new THREE.CanvasTexture(ctx.canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

// A small studio environment for chrome fittings and clear-coated timber.
// This keeps the hardware reflective even at low reflection resolutions.
export function chromeSky() {
  const ctx = canvas(512, 256)
  const grad = ctx.createLinearGradient(0, 0, 0, 256)
  for (const [p, c] of [
    [0, '#5295ce'],
    [0.32, '#b9ddfc'],
    [0.46, '#ffffff'],
    [0.47, '#2a445b'],
    [0.52, '#0a202c'],
    [0.54, '#b7e0ec'],
    [0.57, '#315c70'],
    [0.65, '#6b3421'],
    [1, '#120e0b'],
  ] as const)
    grad.addColorStop(p, c)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 256)
  ctx.fillStyle = '#fff'
  ctx.fillRect(40, 0, 36, 120)
  ctx.fillRect(300, 10, 20, 111)
  const tex = new THREE.CanvasTexture(ctx.canvas)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}
