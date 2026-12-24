import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { random, shores, surface, type Shore } from '../game/world'

// Painted plaster, louvred shutters, stone mouldings and iron balconies.
// A single atlas covers every villa including the campanile.
function facades() {
  const rand = random(9982)
  const c = document.createElement('canvas')
  c.width = 2048
  c.height = 1024
  const ctx = c.getContext('2d')!
  function rect(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  const tones = ['#ffdf9d', '#f3aa84', '#fff2d6', '#f5c377', '#ed9870', '#ffebbf', '#f6d6ac', '#f9e5bc']
  for (let style = 0; style < 8; style++) {
    ctx.save()
    ctx.translate((style % 4) * 512, style >= 4 ? 512 : 0)
    rect(0, 0, 512, 512, tones[style])
    if (style === 7) {
      rect(26, 0, 460, 512, '#dca67d')
      rect(37, 0, 438, 512, '#f2d7ac')
      for (const x of [94, 275]) {
        ctx.beginPath()
        ctx.arc(x + 72, 195, 72, Math.PI, 2 * Math.PI)
        ctx.lineTo(x + 144, 410)
        ctx.lineTo(x, 410)
        ctx.closePath()
        ctx.fillStyle = '#302925'
        ctx.fill()
        ctx.strokeStyle = '#fff4d1'
        ctx.lineWidth = 14
        ctx.stroke()
        rect(x, 368, 144, 15, '#644d42')
      }
    } else {
      const floors = style % 3 === 0 ? 3 : 2
      const columns = style % 2 ? 4 : 5
      const shutter = style % 2 ? '#304641' : '#34504a'
      for (let j = 0; j < floors; j++) {
        const h = 512 / floors,
          y = h * j
        rect(0, y, 512, 6, 'rgba(62,31,13,.29)')
        rect(0, y, 512, 3, '#ffefcb')
        for (let i = 0; i < columns; i++) {
          const x = ((i + 0.5) * 512) / columns
          ctx.save()
          ctx.translate(x * 0.26, 0)
          ctx.scale(0.74, 1)
          const door = j === floors - 1 && i === Math.floor(columns / 2)
          const b = y + h * 0.22,
            l = h * (door ? 0.78 : 0.56)
          rect(x - 29, b - 7, 63, l + 22, 'rgba(63,36,18,.24)')
          rect(x - 30, b - 9, 59, l + 18, '#fff2d8')
          rect(x - 24, b - 2, 48, l + 5, '#211e20')
          rect(x - 21, b + 6, 40, l - 6, door ? '#573726' : '#435056')
          rect(x - 3, b, 4, l, '#211f19')
          rect(x - 22, b + l * 0.36, 42, 4, '#292421')
          rect(x - 33, b - 12, 66, 7, '#fff7dc')
          if (door) {
            ctx.restore()
            continue
          }
          for (const s of [-1, 1]) {
            const left = x + s * 35 - 10
            rect(left + 4, b + 5, 20, l, '#9b8067')
            rect(left, b, 20, l, shutter)
            for (let k = 3; k < l; k += 5) rect(left + 1, b + k, 18, 2, '#20352d')
          }
          if (j === floors - 2 && style % 3 !== 1) {
            rect(x - 37, b + l - 30, 74, 4, '#292421')
            for (let k = -36; k <= 36; k += 6) rect(x + k, b + l - 30, 2, 35, '#292421')
            rect(x - 41, b + l + 6, 82, 7, '#fff5d9')
            if (rand() < 0.67) {
              rect(x - 26, b + l - 14, 52, 10, '#854524')
              for (let k = 0; k < 55; k++)
                rect(
                  x + rand() * 57 - 29,
                  b + l - rand() * 16 - 14,
                  5,
                  6,
                  rand() < 0.46 ? '#a43334' : '#3c5521',
                )
            }
          }
          ctx.restore()
        }
      }
    }
    const shade = ctx.createLinearGradient(0, 0, 0, 512)
    shade.addColorStop(0, '#5e3b2ccf')
    shade.addColorStop(0.105, '#62372700')
    shade.addColorStop(0.87, '#50271000')
    shade.addColorStop(1, '#30261b49')
    ctx.fillStyle = shade
    ctx.fillRect(0, 0, 512, 512)
    ctx.restore()
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function village() {
  const root = new THREE.Group()
  const map = facades(),
    rand = random(304)
  const stucco = new THREE.MeshLambertMaterial({ map })
  const solid = new THREE.MeshLambertMaterial({ flatShading: true })
  const base = new THREE.BoxGeometry()
  const blocks = Array.from({ length: 8 }, (_, kind) => {
    const g = base.clone()
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        (uv.getX(i) * 0.992 + 0.004 + (kind % 4)) / 4,
        (uv.getY(i) * 0.992 + 0.004 + (kind < 4 ? 1 : 0)) / 2,
      )
    }
    return g
  })
  const roof = base.clone()
  const pos = roof.getAttribute('position')
  for (let i = 0; i < pos.count; i++)
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * 0.49)
      pos.setZ(i, pos.getZ(i) * 0.014)
    }
  roof.computeVertexNormals()
  const kinds = [
    ...blocks,
    base,
    roof,
    new THREE.ConeGeometry(0.71, 1, 4).rotateY(Math.PI * 0.25),
    new THREE.IcosahedronGeometry(0.63),
  ]
  const batches = kinds.map(() => [] as { matrix: THREE.Matrix4; c: THREE.Color }[])
  const dummy = new THREE.Object3D()
  function add(
    index: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle: number,
    color = '#ffffff',
  ) {
    dummy.position.set(x, y, z)
    dummy.rotation.set(0, angle, 0)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    batches[index].push({ matrix: dummy.matrix.clone(), c: new THREE.Color(color) })
  }
  const tiles = ['#a34d32', '#bc5a3a', '#884534', '#ad4d30']
  function villa(s: Shore, a: number, r: number, w: number, h: number, style: number) {
    const { x, y, z } = surface(s, a, r)
    const yaw = Math.PI / 2 - a
    const d = w * 0.66
    const cx = Math.cos(yaw),
      sz = Math.sin(yaw)
    add(8, x, y - 2.5, z, w + 0.55, 5.4, d + 0.6, yaw, '#a69174')
    add(style, x, y + h / 2, z, w, h, d, yaw)
    add(8, x, y + h, z, w + 0.61, 0.42, d + 0.62, yaw, '#f3d8ad')
    add(9, x, y + h + w * 0.088, z, w + 1.22, w * 0.17, d + 1.16, yaw, tiles[style % 4])
    add(8, x + w * 0.31 * cx, y + h + w * 0.149, z - w * 0.31 * sz, 0.78, 1.62, 0.82, yaw, '#eabf8d')
    add(
      8,
      x + w * 0.31 * cx,
      y + h + w * 0.149 + 0.87,
      z - w * 0.31 * sz,
      0.96,
      0.21,
      0.97,
      yaw,
      '#813e28',
    )
    if (w > 15) {
      add(8, x + sz * d * 0.53, y + h * 0.49, z + cx * d * 0.53, w * 0.69, 0.35, 1.4, yaw, '#f9e5bd')
      for (const side of [-1, 1]) {
        add(
          8,
          x + sz * d * 0.55 + side * w * 0.29 * cx,
          y + h * 0.24,
          z + cx * d * 0.55 - side * w * 0.29 * sz,
          0.39,
          h * 0.48,
          0.39,
          yaw,
          '#ffedcc',
        )
      }
    }
  }
  function tower(s: Shore, a: number, r: number, k: number) {
    const { x, y, z } = surface(s, a, r)
    const yaw = Math.PI / 2 - a
    const part = (i: number, level: number, w: number, h: number, c: string) =>
      add(i, x, y + level * k, z, w * k, h * k, w * k, yaw, c)
    part(8, 8, 5.15, 19, '#e2b384')
    part(8, 17.4, 5.76, 0.52, '#fff2d1')
    part(7, 20.2, 5.22, 5.35, '#fff8ed')
    part(8, 23, 5.93, 0.52, '#fff1c9')
    part(8, 23.54, 5.46, 0.55, '#8f523e')
    part(10, 27.6, 5.23, 7.9, '#654032')
    part(8, 32, 0.14, 2.4, '#45382c')
    add(8, x, y + 32.5 * k, z, 1.1 * k, 0.13 * k, 0.14 * k, yaw, '#45382c')
    for (const u of [-2.51, 2.51])
      for (const v of [-2.51, 2.51]) {
        add(
          8,
          x + k * (u * Math.cos(yaw) + v * Math.sin(yaw)),
          y + 8 * k,
          z + k * (v * Math.cos(yaw) - u * Math.sin(yaw)),
          0.46 * k,
          18 * k,
          0.46 * k,
          yaw,
          '#ffebc3',
        )
      }
  }
  tower(shores[0], 0.065, 0.834, 0.92)
  tower(shores[1], 3.24, 0.814, 0.78)
  for (const [i, s] of shores.entries()) {
    if (i < 2) {
      const axis = i === 0 ? 0 : Math.PI
      for (let j = -11; j <= 11; j++) {
        const a = axis + j * 0.163
        if (j === 0 || j === 4 || j === -6) continue
        villa(s, a, 0.895 + rand() * 0.035, 10.8 + rand() * 5, 6.1 + rand() * 5, Math.floor(rand() * 7))
      }
      for (let j = -8; j <= 8; j++) {
        if (j === 0) continue
        villa(s, axis + j * 0.205, 0.675, 12 + rand() * 5, 9 + rand() * 5, Math.floor(rand() * 7))
      }
      for (let j = -3; j <= 3; j += 2)
        villa(s, axis + j * 0.31, 0.42, 15, 10 + rand() * 4, Math.floor(rand() * 7))
    } else if (i !== 9) {
      const axis = Math.atan2(-s.z, -s.x)
      for (let j = -19; j <= 19; j++) {
        if (rand() < 0.18) continue
        villa(s, axis + j * 0.103, 0.94, 14 + rand() * 9, 9 + rand() * 10, Math.floor(rand() * 7))
        if (rand() < 0.54)
          villa(
            s,
            axis + j * 0.103 + 0.03,
            0.76,
            16 + rand() * 8,
            10 + rand() * 7,
            Math.floor(rand() * 7),
          )
      }
    }
    if (i >= 2) continue
    const n = Math.floor(s.rx * 2.5)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2
      const { x, z } = surface(s, a, 1)
      const size = 1 + rand() * 2.5
      add(
        11,
        x,
        0.25,
        z,
        size * 1.37,
        1 + rand() * 1.56,
        size,
        rand() * Math.PI,
        ['#6e6553', '#736f67', '#948b7c', '#55564a'][j % 4],
      )
    }
  }
  batches.forEach((batch, i) => {
    if (!batch.length) return
    const mesh = new THREE.InstancedMesh(kinds[i], i < 8 ? stucco : solid, batch.length)
    if (i === 11) mesh.layers.set(1)
    batch.forEach(({ matrix, c }, j) => {
      mesh.setMatrixAt(j, matrix)
      mesh.setColorAt(j, c)
    })
    root.add(mesh)
  })
  return {
    root,
    dispose: () => {
      root.children.forEach((m) => (m as THREE.InstancedMesh).dispose())
      kinds.forEach((g) => g.dispose())
      solid.dispose()
      stucco.dispose()
      map.dispose()
    },
  }
}
export function Buildings() {
  const villageModel = useMemo(village, [])
  useEffect(() => villageModel.dispose, [villageModel])
  return <primitive object={villageModel.root} />
}
