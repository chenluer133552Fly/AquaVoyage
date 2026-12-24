import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, freshVoyage, cruiseSpeed } from '../src/game/simulation.ts'
import { shores } from '../src/game/world.ts'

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
  assert.ok(v.z < 0 && v.speed < cruiseSpeed)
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
  const slow = run(freshVoyage(), 60, 2, 'KeyA')
  const port = run(freshVoyage(), 60, 2, 'KeyA', 'KeyW')
  const starboard = run(freshVoyage(), 60, 2, 'KeyD', 'KeyW')
  assert.ok(port.heading > slow.heading && port.x < 0)
  assert.equal(port.heading, -starboard.heading)
  assert.equal(port.x, -starboard.x)
})
test('shore prevents penetration and allows reversing away', () => {
  const v = freshVoyage()
  v.heading = Math.atan2(-shores[0].x, -shores[0].z)
  run(v, 60, 30, 'KeyW')
  assert.ok(v.contact > 0 && v.speed === 0)
  const before = v.distance
  run(v, 60, 3, 'KeyS')
  assert.ok(v.distance > before && v.contact === 0)
})

test('central channel stays clear until reaching the northern limit', () => {
  const v = run(freshVoyage(), 30, 190, 'KeyW', 'ShiftLeft')
  assert.ok(v.z < -2300 && v.z >= -2370)
  assert.equal(v.speed, 0)
  assert.ok(v.contact > 0)
})

test('a moored vessel blocks forward travel', () => {
  const v = freshVoyage()
  v.heading = -Math.atan2(48, 133)
  run(v, 30, 30, 'KeyW')
  assert.ok(v.contact > 0 && v.speed === 0)
  assert.ok(Math.hypot(v.x - 48, v.z + 133) >= 10)
})
