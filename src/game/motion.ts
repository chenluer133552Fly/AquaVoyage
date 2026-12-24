import { boat, topSpeed } from './simulation'
import { useSession } from './session'

export const swell = { time: 0, lift: 0, pitch: 0, roll: 0 }
export function updateSwell(dt: number) {
  if (useSession.getState().phase === 'paused') return
  const t = (swell.time += Math.min(dt, 0.1))
  const { x, z, speed, engine, turn } = boat
  const power = Math.abs(speed) / topSpeed
  const wave = t * 1.48 + 0.12 * x + 0.23 * z
  const chop = t * 2.25 - 0.35 * x + 0.16 * z
  const vibration = Math.sin(37 * t) * Math.abs(engine) * (0.25 + power)
  swell.lift = 0.038 * Math.sin(wave) + 0.016 * Math.cos(chop) + 0.004 * vibration + 0.046 * power
  swell.pitch =
    0.0058 * Math.cos(wave) +
    0.0029 * Math.sin(chop) +
    0.017 * engine -
    0.009 * power +
    0.00086 * vibration
  swell.roll =
    0.007 * Math.sin(t * 1.08 + 0.09 * z) + 0.002 * Math.cos(chop) + turn * Math.sqrt(power) * 0.15
}
