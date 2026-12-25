export const bridge = { x: 600, z: 270, span: 25, arches: 11, halfDepth: 5, pier: 4 }

export type Point = { x: number; z: number }
export type Sight = Point & {
  id: string
  name: string
  italian: string
  area: string
  detail: string
  yaw: number
  view: Point
  clearing: number
}

function spot(
  id: string,
  name: string,
  italian: string,
  area: string,
  detail: string,
  x: number,
  z: number,
  yaw: number,
  viewX: number,
  viewZ: number,
  clearing: number,
): Sight {
  return { id, name, italian, area, detail, x, z, yaw, view: { x: viewX, z: viewZ }, clearing }
}

// Local +Z points out across the lake. Viewpoints lie on navigable water,
// independent of the building footprint and of the map's label positions.
export const sights = [
  spot(
    'bellagio',
    '贝拉焦湖滨',
    'Bellagio',
    '贝拉焦',
    '彩色旅馆沿码头排开，穿过拱廊，长石阶一路通往山坡上的钟楼。',
    -52,
    -171,
    1.89,
    45,
    -229,
    73,
  ),
  spot(
    'varenna',
    '瓦伦纳渔港',
    'Varenna',
    '瓦伦纳',
    '三道木拱的露琪亚渔船泊在水边，红栏杆步道背后是沿山坡而建的彩色渔屋。',
    145,
    -193,
    -1.18,
    8,
    -172,
    74,
  ),
  spot(
    'carlotta',
    '卡洛塔别墅',
    'Villa Carlotta',
    '特雷梅佐',
    '喷泉两旁的对称石阶穿过层层杜鹃花坛，通向白色别墅。',
    -335,
    -466,
    2.3,
    -245,
    -546,
    69,
  ),
  spot(
    'balbianello',
    '巴尔比亚内洛别墅',
    'Villa del Balbianello',
    '伦诺',
    '看拉韦多半岛顶端的爬藤拱廊、修成伞形的树冠和一对钟塔。',
    -225,
    266,
    2.78,
    -182,
    163,
    62,
  ),
  spot(
    'comacina',
    '科马奇纳岛',
    'Isola Comacina',
    '奥苏乔',
    '沿岛岸绕行，林木间能看到圣若望教堂和石砌遗址。',
    -248,
    86,
    2.45,
    -182,
    9,
    36,
  ),
  spot(
    'vezio',
    '韦齐奥城堡',
    'Castello di Vezio',
    '瓦伦纳',
    '抬头看山脊上的方形主塔和沿坡展开的中世纪城墙。',
    276,
    -277,
    -1.31,
    13,
    -354,
    48,
  ),
  spot(
    'nesso',
    '内索峡谷瀑布',
    'Orrido di Nesso',
    '内索',
    '从湖面透过奇韦拉石桥的拱洞，望向夹在岩壁间的瀑布。',
    -210,
    503,
    1.84,
    -95,
    471,
    63,
  ),
  spot(
    'lecco',
    '莱科十一孔桥',
    'Ponte Azzone Visconti',
    '莱科',
    '对准两座桥墩之间的拱洞，驾船从老石桥下穿过。',
    bridge.x,
    bridge.z,
    -Math.PI / 2,
    447,
    bridge.z,
    0,
  ),
]

export function reserved(x: number, z: number, extra = 0) {
  if (x > -97 && x < 26 && z < -870 && z > -970) return true
  if (Math.abs(x - bridge.x) < 20 && Math.abs(z - bridge.z) < 156) return true
  return sights.some(
    (p) => p.clearing > 0 && (x - p.x) ** 2 + (z - p.z) ** 2 < (p.clearing + extra) ** 2,
  )
}

export function direction(from: Point, to: Point) {
  return Math.atan2(from.x - to.x, from.z - to.z)
}
export function distance(from: Point, to: Point) {
  return Math.hypot(from.x - to.x, from.z - to.z)
}

// Quay front in local coordinates; the hull needs a little clearance at the quay and jetty.
export const quays: Record<string, [number, number, number, number?]> = {
  bellagio: [55, 15, -34, -20],
  varenna: [54, 20, -33, 24],
  carlotta: [51, 17, -23],
  balbianello: [36, 20, -24, 18],
  comacina: [26, 15, -18],
  nesso: [42, 19, -24],
}
export const obstacles = sights
  .filter((p) => p.id in quays)
  .map((p) => {
    const [width, front, back, dock] = quays[p.id]
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw)
    return (x: number, z: number) => {
      const u = (x - p.x) * c - (z - p.z) * s,
        v = (x - p.x) * s + (z - p.z) * c
      return (
        (Math.abs(u) < width + 4 && v < front + 4 && v > back - 4) ||
        (dock !== undefined && Math.abs(u - dock) < 11 && v < front + 22 && v > front)
      )
    }
  })
