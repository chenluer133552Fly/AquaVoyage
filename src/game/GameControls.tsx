import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group } from 'three'
import { boat, driveKeys, keys } from './simulation'
import { input, synchronize, useSession } from './session'
import { sights } from './sights'
import { FirstPersonCamera } from '../scene/FirstPersonCamera'
import { Boat } from '../scene/Boat'
import { swell, updateSwell } from './motion'

export function GameControls() {
  const vessel = useRef<Group>(null!)
  useEffect(() => {
    // Follow a shared link once, or when the address actually changes.
    // Remounts after a suspended asset resolves must not move the boat.
    function followLink() {
      const destination = sights.find((p) => location.hash === '#' + p.id)
      if (destination) useSession.getState().visit(destination)
    }
    if (!useSession.getState().loaded) {
      useSession.setState({ loaded: true })
      followLink()
    }
    window.addEventListener('hashchange', followLink)
    function down(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const game = useSession.getState()
      if (!e.repeat && e.code === 'KeyM') {
        game.atlas()
        return
      }
      if (game.chart) {
        if (e.code === 'Escape') game.atlas()
        return
      }
      if (!e.repeat && e.code === 'KeyT') game.changeLight()
      if (!e.repeat && e.code === 'KeyR') game.cruise()
      if (!e.repeat && e.code === 'KeyV') game.mute()
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (e.repeat) return
        if (game.help) game.guide(false)
        else if (game.phase === 'paused') game.resume()
        else game.pause()
      }
      if (game.phase !== 'running' || !driveKeys.includes(e.code)) return
      e.preventDefault()
      if (!e.repeat) input(e.code, true)
    }
    function up(e: KeyboardEvent) {
      if (keys.has(e.code)) input(e.code, false)
    }
    function blur() {
      synchronize()
      keys.clear()
    }
    function hidden() {
      if (document.hidden) useSession.getState().pause()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('hashchange', followLink)
      keys.clear()
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  useFrame((_, dt) => {
    synchronize()
    updateSwell(dt)
    vessel.current.position.set(boat.x, swell.lift, boat.z)
    vessel.current.rotation.set(swell.pitch, boat.heading, swell.roll, 'YXZ')
  }, -5)
  return (
    <group ref={vessel}>
      <Boat />
      <FirstPersonCamera />
    </group>
  )
}
