import { useEffect } from 'react'
import { useSession } from './session'
import { boat, topSpeed } from './simulation'
import { shores } from './world'

export function Ambience() {
  useEffect(() => {
    const tracks = ['lake', 'motor', 'birds'].map((file) => {
      const track = new Audio(import.meta.env.BASE_URL + file + '.wav')
      track.loop = true
      track.volume = 0
      return track
    })
    const [lake, motor, birds] = tracks
    motor.preservesPitch = false
    let active = false
    function levels() {
      if (!active) return
      const power = Math.abs(boat.speed) / topSpeed
      const rpm = Math.min(1, power * 0.68 + Math.abs(boat.engine) * 0.32)
      let coast = 0
      for (const s of shores) {
        const d = (Math.hypot((s.x - boat.x) / s.rx, (s.z - boat.z) / s.rz) - 1) * Math.min(s.rx, s.rz)
        coast = Math.max(coast, 1 - d / 270)
      }
      birds.volume = (0.032 + 0.139 * coast) * (1 - 0.69 * power)
      lake.volume = 0.49 + 0.35 * power
      motor.volume = 0.014 + rpm * 0.234
      motor.playbackRate = 0.78 + rpm * 0.97
    }
    function play() {
      const state = useSession.getState()
      active = state.phase === 'running' && !state.muted && !document.hidden
      levels()
      for (const t of tracks) {
        if (!active) t.pause()
        else if (t.paused)
          void t.play().catch(() => {
            /* First pointer or key unlocks deep links. */
          })
      }
    }
    const off = useSession.subscribe(play)
    window.addEventListener('pointerdown', play)
    window.addEventListener('keydown', play)
    const timer = window.setInterval(levels, 100)
    play()
    return () => {
      off()
      window.removeEventListener('pointerdown', play)
      window.removeEventListener('keydown', play)
      window.clearInterval(timer)
      tracks.forEach((t) => {
        t.pause()
        t.removeAttribute('src')
        t.load()
      })
    }
  }, [])
  return null
}
