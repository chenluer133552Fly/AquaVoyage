import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { advance, freshVoyage, cruiseSpeed } from '../src/game/simulation.ts'
import { shores, lanes, navigable } from '../src/game/world.ts'
import { sights, bridge, direction, quays } from '../src/game/sights.ts'
import { course, clearLine, vicinity } from '../src/game/navigation.ts'
import { tour, routes, togglePilot, scenicLook, helmError } from '../src/game/itinerary.ts'
import { departure, groundPoint, shoreSegments, surface } from '../src/game/world.ts'
const openLake = () => ({ ...freshVoyage(), x: 0, z: 0, heading: 0, leg: 0 })

function run(v, fps, seconds, ...inputs) {
  const held = new Set(inputs)
  for (let i = 0; i < seconds * fps; i++) advance(v, held, 1 / fps)
  return v
}

test('1, 10, 30, 60 and 144 Hz follow the same curve and coast', () => {
  const trials = [1, 10, 30, 60, 144].map((fps) => {
    const v = freshVoyage()
    run(v, fps, 3, 'KeyW', 'ShiftLeft')
    run(v, fps, 2, 'KeyW', 'KeyA')
    run(v, fps, 3)
    return [v.x, v.z, v.heading, v.distance, v.speed]
  })
  for (const trial of trials) assert.deepEqual(trial, trials[0])
})
test('throttle, boost, momentum, braking and reversal', () => {
  const v = run(freshVoyage(), 60, 5, 'KeyW')
  assert.ok(v.z > departure.z && v.speed < cruiseSpeed)
  run(v, 60, 4, 'KeyW', 'ShiftRight')
  const max = v.speed
  assert.ok(max > cruiseSpeed)
  run(v, 60, 1)
  assert.ok(v.speed > 0 && v.speed < max)
  run(v, 60, 2, 'Space', 'KeyW')
  assert.ok(v.speed < 1)
  run(v, 60, 2, 'KeyS')
  assert.ok(v.speed < 0)
})
test('steering depends on speed and turns in both directions', () => {
  const slow = run(openLake(), 60, 2, 'KeyA')
  const port = run(openLake(), 60, 2, 'KeyA', 'KeyW')
  const starboard = run(openLake(), 60, 2, 'KeyD', 'KeyW')
  assert.ok(port.heading > slow.heading && port.x < 0)
  assert.equal(port.heading, -starboard.heading)
  assert.equal(port.x, -starboard.x)
})
test('shore prevents penetration and allows reversing away', () => {
  const v = openLake()
  v.heading = Math.atan2(-shores[0].x, -shores[0].z)
  run(v, 60, 30, 'KeyW')
  assert.ok(v.contact > 0 && v.speed === 0)
  const before = v.distance
  run(v, 60, 3, 'KeyS')
  assert.ok(v.distance > before && v.contact === 0)
})

test('central channel stays clear until reaching the northern limit', () => {
  const v = run({ ...openLake(), z: -1140 }, 30, 190, 'KeyW', 'ShiftLeft')
  assert.ok(v.z < -2300 && v.z >= -2370)
  assert.equal(v.speed, 0)
  assert.ok(v.contact > 0)
})

test('a moored vessel blocks forward travel', () => {
  const v = openLake()
  v.heading = -Math.atan2(48, 133)
  run(v, 30, 30, 'KeyW')
  assert.ok(v.contact > 0 && v.speed === 0)
  assert.ok(Math.hypot(v.x - 48, v.z + 133) >= 10)
})

test('boost reaches 120 km/h and the boat can stop from full speed', () => {
  const v = run(freshVoyage(), 60, 10, 'KeyW', 'ShiftLeft')
  assert.ok(Math.abs(v.speed * 3.6 - 120) < 0.01)
  run(v, 60, 4, 'Space')
  assert.equal(v.speed, 0)
})

test('all viewpoints are afloat and show the matching local guide', () => {
  assert.equal(sights.length, 8)
  for (const site of sights) {
    assert.ok(navigable(site.view.x, site.view.z), site.id)
    const local = vicinity({ ...site.view, heading: direction(site.view, site) })
    assert.equal(local.site.id, site.id)
    assert.ok(local.close)
    const quay = quays[site.id]
    if (!quay) continue
    const dock = quay[3] ?? 0,
      front = quay[1] + (quay[3] === undefined ? 0 : 12)
    const c = Math.cos(site.yaw),
      s = Math.sin(site.yaw)
    assert.equal(navigable(site.x + dock * c + front * s, site.z - dock * s + front * c), false, site.id)
  }
})

test('every pair of viewpoints and the starting point have a clear coastal route', () => {
  for (const from of [departure, { x: 0, z: 0 }, ...sights.map((s) => s.view)]) {
    for (const site of sights) {
      if (from === site.view) continue
      const path = course(from, site.view)
      assert.equal(path.at(-1), site.view)
      path.forEach((p, i) => assert.ok(clearLine(i ? path[i - 1] : from, p), site.id))
    }
  }
})

test('a boat can go under the Lecco bridge but cannot cross a pier', () => {
  for (const [offset, pass] of [
    [0, true],
    [bridge.span / 2, false],
  ]) {
    const v = { ...freshVoyage(), x: bridge.x - 60, z: bridge.z + offset, heading: -Math.PI / 2 }
    run(v, 60, 4, 'KeyW', 'ShiftLeft')
    assert.equal(v.x > bridge.x + 10, pass)
    assert.equal(v.contact === 0, pass)
  }
})

test('excursion boats stay in open water with clearance for their hulls', () => {
  for (const lane of lanes) {
    for (let i = 0; i < 360; i++) {
      const x = lane.x + Math.cos((i * Math.PI) / 180) * lane.rx,
        z = lane.z + Math.sin((i * Math.PI) / 180) * lane.rz
      for (let j = 0; j < 12; j++)
        assert.ok(navigable(x + 13 * Math.cos((j * Math.PI) / 6), z + 13 * Math.sin((j * Math.PI) / 6)))
    }
  }
})

test('departing by hand brings Bellagio progressively closer without any waypoint jumps', () => {
  const v = freshVoyage(),
    town = sights.find((s) => s.id === 'bellagio')
  const range = () => Math.hypot(town.x - v.x, town.z - v.z)
  assert.ok(navigable(v.x, v.z) && range() > 700)
  assert.ok(!navigable(v.x + 5, v.z))
  run(v, 60, 6, 'KeyW')
  assert.ok(range() < 700 && v.z > -877)
  const d = range()
  run(v, 60, 11, 'KeyW', 'ShiftLeft')
  assert.ok(range() < d - 300)
  run(v, 60, 10, 'KeyW', 'ShiftLeft')
  assert.ok(range() < 85 && v.contact === 0)
  assert.ok(Math.abs(v.distance - (v.z - departure.z)) < 1e-6)
})

test('continuous tour sails past town, around the island and peninsula to Nesso without collisions', () => {
  const v = freshVoyage(),
    noKeys = new Set(),
    visited = new Set()
  togglePilot(v)
  let last = 1
  for (let i = 0; i < 1800; i++) {
    const { x, z, distance } = v
    advance(v, noKeys, 0.1)
    assert.equal(v.contact, 0)
    assert.ok(v.leg >= last && v.leg <= last + 1)
    last = v.leg
    assert.ok(Math.hypot(x - v.x, z - v.z) < 2.2 && v.distance >= distance)
    const landmark = tour[v.leg]?.look
    if (landmark && Math.abs(scenicLook(v)) > 0.6) visited.add(landmark.id)
  }
  assert.deepEqual([...visited], ['bellagio', 'comacina', 'balbianello'])
  assert.ok(Math.abs(helmError(v)) < 0.06, 'finish facing the Nesso waterfall')
  assert.equal(v.leg, tour.length)
  assert.equal(v.speed, 0)
  assert.equal(v.pilot, false)
  assert.ok(v.distance > 1750)
  assert.ok(Math.hypot(v.x - tour.at(-1).x, v.z - tour.at(-1).z) < 7)
  run(v, 60, 17, 'KeyS')
  assert.equal(v.leg, 0, 'leave the arrival cue behind when returning to open water')
})

test('the helm cannot pull a distant boat back to the tour', () => {
  const v = { ...freshVoyage(), x: 125, z: 5, leg: 0 }
  assert.ok(navigable(v.x, v.z))
  togglePilot(v)
  run(v, 60, 3)
  assert.ok(!v.pilot && v.distance === 0 && v.leg === 0)
})

test('east cruise reaches the gardens, castle and harbour and sails through the central arch', () => {
  const noKeys = new Set()
  const visited = new Set()
  for (const fps of [1, 10, 60]) {
    const v = { ...freshVoyage(), route: 'east' }
    togglePilot(v)
    let crossed = false
    for (let i = 0; i < 185 * fps && v.pilot; i++) {
      const { x, z, distance } = v
      advance(v, noKeys, 1 / fps)
      assert.equal(v.contact, 0)
      assert.ok(Math.hypot(v.x - x, v.z - z) <= 20 / fps)
      assert.ok(v.distance >= distance)
      if (x < bridge.x && v.x >= bridge.x) {
        crossed = true
        assert.ok(Math.abs(v.z - bridge.z) < 1, 'hold centreline')
      }
      const site = routes.east[v.leg]?.look
      if (site) {
        const info = vicinity(v, site)
        if (info.close && info.site === site) visited.add(site.id)
      }
    }
    assert.ok(crossed)
    assert.equal(v.pilot, false)
    assert.equal(v.speed, 0)
    assert.equal(v.leg, routes.east.length)
    assert.ok(Math.abs(helmError(v)) < 0.06)
    assert.ok(v.distance > 1850 && v.distance < 1870)
    assert.deepEqual([...visited], ['carlotta', 'vezio', 'varenna', 'lecco'])
    visited.clear()
  }
})

test('each marked cruise segment is navigable and together they cover all landmarks', () => {
  const sites = new Set()
  for (const route of Object.values(routes)) {
    for (let i = 1; i < route.length; i++) {
      assert.ok(clearLine(route[i - 1], route[i]), route[i].name)
      if (route[i].look) sites.add(route[i].look)
    }
  }
  assert.deepEqual(sites, new Set(sights))
})

test('castle introductions only interrupt the shipping lane when looking towards Vezio', () => {
  const site = sights.find((s) => s.id === 'vezio')
  assert.equal(vicinity({ ...site.view, heading: Math.PI }).close, false)
  assert.equal(vicinity({ ...site.view, heading: direction(site.view, site) }).close, true)
})

test('the vegetation sampler follows both triangles of each terrain cell', () => {
  for (const shore of shores) {
    const count = shoreSegments(shore)
    const point = (x, y) => surface(shore, (2 * Math.PI * x) / count, (3 * y) / count)
    for (let i = 0; i < count; i += 5) {
      const j = Math.floor(count / 3) - 2
      const a = point(i, j),
        b = point(i + 1, j + 1)
      for (const [u, v, c] of [
        [0.8, 0.4, point(i + 1, j)],
        [0.4, 0.8, point(i, j + 1)],
      ]) {
        const p = groundPoint(shore, (2 * Math.PI * (i + u)) / count, (3 * (j + v)) / count)
        for (const k of ['x', 'y', 'z'])
          assert.ok(Math.abs(p[k] - (0.2 * a[k] + 0.4 * b[k] + 0.4 * c[k])) < 1e-8)
      }
    }
  }
})

test('the local GLB contains all six building variants and their textures', () => {
  const base = new URL('../public/como/', import.meta.url)
  const data = readFileSync(new URL('lakefront.glb', base))
  assert.equal(data.toString('ascii', 0, 4), 'glTF')
  assert.equal(data.readUInt32LE(4), 2)
  assert.equal(data.readUInt32LE(8), data.length)
  const doc = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  for (const part of ['Front', 'Far', 'Roof', 'Trim']) {
    for (let i = 0; i < 6; i++) {
      const node = doc.nodes.find((n) => n.name === part + i)
      const attributes = doc.meshes[node.mesh].primitives[0].attributes
      assert.ok(doc.accessors[attributes.POSITION].count > 0)
      assert.ok(attributes.COLOR_0 !== undefined)
    }
  }
  assert.equal(doc.images[0].uri, 'facciate.jpg')
  for (const file of [
    doc.images[0].uri,
    'botany.webp',
    'forest.webp',
    'cliff_side.jpg',
    'medieval_wall_02.jpg',
  ])
    assert.ok(existsSync(new URL(file, base)), file)
})

test('manual steering takes over immediately from the assisted helm', () => {
  const v = freshVoyage()
  togglePilot(v)
  run(v, 60, 17)
  assert.equal(v.pilot, true)
  run(v, 60, 0.5, 'KeyD')
  assert.ok(!v.pilot && v.turn < 0)
  togglePilot(v)
  assert.equal(v.pilot, true)
  run(v, 60, 1, 'Space')
  assert.ok(!v.pilot && v.speed < 5)
})
