import { Mason, cream, trim, shale, pine } from './stonework'
import { campanile } from './villages'

function figure(m: Mason, x: number, y: number, z: number) {
  m.box(cream, x, y + 0.67, z, 1.42, 1.34, 1.4)
  m.box(trim, x, y + 1.35, z, 1.68, 0.19, 1.68)
  m.round(trim, x, y + 2.46, z, 0.87, 2.36, 0.72)
  m.round(trim, x, y + 3.69, z, 0.58, 0.65)
  m.beam(trim, [x - 0.38, y + 3, z], [x - 0.7, y + 2.39, z + 0.36], 0.24)
  m.beam(trim, [x + 0.33, y + 3.21, z], [x + 0.66, y + 3.69, z + 0.07], 0.22)
}

export function balbianello(m: Mason) {
  // Garden terraces taper toward the tip of the Lavedo promontory.
  m.terrace(0, 3.15, 1, 54, 33)
  m.terrace(-3, 7, -4, 55, 26)
  m.terrace(-4, 12, -14, 57, 27)
  m.terrace(-1, 16.5, -30, 58, 22)
  m.palace(8, 16.5, -28, 33, 15, 3, 7, '#efc487')
  m.palace(17, 12, -11, 15, 13, 3, 3, '#f9d897')
  for (const x of [10.6, 23.4]) campanile(m, x, 12, -6, 4.6, 20, '#aa5a39')
  m.palace(-19, 16.5, -32, 18, 12, 2, 4, '#f5d1a2')
  // Loggia Durini with open arches, climbing fig and clipped crowns.
  for (const z of [-10, -3]) {
    m.arcade(-11, 12.1, z, 3, 6, 9, '#f9d592')
    for (let i = 0; i < 21; i++)
      m.rock(i % 3 ? pine : '#4f7027', i - 21, 20.65 + m.rand(), z + 0.58, 2.7, 1 + m.rand(), 1.42)
    for (let i = 0; i <= 3; i++)
      for (let j = 0; j < 8; j++) m.rock(pine, i * 6 - 20, 12.9 + j, z + 0.54, 1 + m.rand(), 2.15, 1.25)
  }
  m.roof(-11, 21.2, -6.5, 21, 2.8, 9)
  m.rail(-10, 12, 0.03, 23)
  for (const x of [-29, -23, 3, 27, 31]) m.tree(x, 5, -13, 18 + m.rand() * 10, true)
  m.tree(-22, 7, 5, 14)
  m.tree(4, 7, 4, 13)
  for (const x of [-22, -10, 1, 24]) figure(m, x, 3.25, 16)
  m.stairs(15, 3.17, 16, 5, 12, 0.32, 0.6)
  m.stairs(15, 7, 8.7, 5, 16, 0.314, 0.58)
  for (let i = 0; i < 40; i++) {
    const a = i * 0.16
    m.rock(i % 3 ? '#83786a' : shale, Math.cos(a) * 32, 0.6, Math.sin(a) * 17, 8, 4 + m.rand() * 4, 6.2)
  }
  m.arcade(-5, 3.15, 15.6, 3, 4.7, 5.2)
  m.roof(-5, 8.38, 13.1, 16.1, 1.6, 7.1)
  m.flowers(-6, 7.1, 7, 17, '#bc3451')
}

export function carlotta(m: Mason) {
  m.terrace(0, 3, 1, 102, 32)
  for (let j = 0; j < 3; j++) {
    const y = 3 + j * 4,
      z = 16 - j * 10
    m.terrace(0, y + 4, z - 18, 90 - j * 6, 17.5)
    for (const b of [-1, 1]) {
      m.stairs(b * (10 + j * 3), y, z, 5.4, 16, 0.25, 0.62)
      m.rail(b * 29, y + 4, z - 9.6, 15)
      m.flowers(b * 30, y, z - 5, 19 - j * 2, ['#ec7c9e', '#d6406c', '#f7b4bb'][j])
      m.tree(b * (44 - j * 2), y, z - 5, 11 + j * 3, true)
      figure(m, b * (13 + j * 3), y, z - 0.42)
    }
    m.flowers(0, y, z - 8.2, 13 + j * 2, '#ca3458')
  }
  m.terrace(0, 15, -28, 69, 27)
  m.palace(0, 15, -29, 56, 15, 3, 13, '#fff3da', '#686354')
  m.palace(0, 15, -26, 21, 13, 4, 5, '#fff9e5', '#644237')
  for (const x of [-26, -22, -10, -6, 6, 10, 22, 26])
    m.box(trim, x, 22.4, Math.abs(x) > 11 ? -21.3 : -19.22, 0.84, 14.7, 0.71)
  m.arcade(0, 15, -16, 3, 5, 5.8, trim)
  m.box(cream, 0, 20.85, -17.9, 16, 0.46, 4.1)
  m.rail(0, 21.08, -15.86, 15)
  for (const x of [-25, -21, 21, 25]) figure(m, x, 15, -16.6)
  // Round basin and two levels of carved stone.
  m.cylinder('#e2d2b5', 0, 3.5, 12, 10, 0.94)
  m.cylinder('#69b9bd', 0, 3.97, 12, 9, 0.12)
  m.cylinder(trim, 0, 5.6, 12, 0.94, 3.6)
  for (let i = 0; i < 2; i++) m.round(cream, 0, 5.3 + 1.7 * i, 12, 4 - i, 0.93)
  m.round(trim, 0, 7.92, 12, 0.77, 1.43)
  for (const b of [-1, 1])
    for (let j = 0; j < 17; j++)
      m.tree(b * (33 + m.rand() * 14), 3 + j * 0.92, 9 - 3.42 * j, 9 + 7 * m.rand(), j % 4 === 0)
}

export function comacina(m: Mason) {
  // Keep the natural rocky perimeter. Only the church and the apse stand high.
  m.terrace(-10, 9, -10, 22, 20)
  m.palace(-10, 9, -10, 13, 17, 2, 3, '#eddfbc')
  m.box(cream, -10, 15, -1.1, 13.3, 12, 0.6)
  m.roof(-10, 21, -5, 14, 3.1, 10.7)
  for (const b of [-1, 1]) m.box(trim, -10 + b * 5.83, 15, -0.65, 0.85, 12, 0.43)
  m.box(trim, -10, 20.78, -0.66, 14, 0.42, 0.66)
  m.round(trim, -10, 17.9, -0.67, 3.08, 3.08, 0.19)
  m.round('#3b4440', -10, 17.9, -0.57, 2.45, 2.46, 0.11)
  m.box(trim, -10, 11.56, -0.72, 3.45, 5.65, 0.36)
  m.box('#624534', -10, 11.56, -0.7, 2.8, 5, 0.4)
  campanile(m, -19, 9, -15, 4.1, 16)
  m.terrace(11, 5, -3, 19, 16)
  m.arcade(8, 5, 1, 2, 4.55, 6.85, '#998872')
  for (let i = 0; i < 15; i++) {
    const a = (Math.PI * i) / 14
    m.box(shale, 12 + Math.cos(a) * 7.6, 5.36, -3 - Math.sin(a) * 6.7, 1.63, 1 + m.rand() * 4, 1.5, a)
  }
  for (const x of [-24, -21, -2, 2, 21, 23]) m.tree(x, 2, 2, 10 + m.rand() * 6, true)
  for (let i = 0; i < 28; i++) {
    const x = m.rand() * 52 - 26
    m.tree(x, 2, -21 - m.rand() * 7, 7 + m.rand() * 8)
    m.rock(shale, x, 0.5, 11 + m.rand() * 2, 6, 3 + m.rand() * 3, 6)
  }
}
