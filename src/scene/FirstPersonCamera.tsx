import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { Group, MathUtils, PerspectiveCamera } from 'three'
import { useSession } from '../game/session'
import { boat } from '../game/simulation'
import { scenicLook } from '../game/itinerary'

// A physical seat, not an orbit target. The head can rotate but never translate
// relative to the hull, even when looking astern or down at the deck.
export function FirstPersonCamera() {
  const seat = useRef<Group>(null!)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const canvas = useThree((s) => s.gl.domElement)
  const size = useThree((s) => s.size)
  const look = useRef({ yaw: 0, pitch: 0, dragging: false })

  useLayoutEffect(() => {
    const anchor = seat.current
    anchor.add(camera)
    camera.position.set(0, 0, 0)
    camera.layers.enable(1)
    return () => {
      anchor.remove(camera)
    }
  }, [camera])
  useLayoutEffect(() => {
    const aspect = size.width / size.height
    camera.fov = MathUtils.clamp(51 + (1.55 - aspect) * 14, 49, 69)
    camera.updateProjectionMatrix()
  }, [camera, size])

  useEffect(() => {
    let id: number | undefined,
      x = 0,
      y = 0
    const target = look.current
    function start(e: PointerEvent) {
      if (e.button !== 0 || id !== undefined || useSession.getState().phase === 'paused') return
      id = e.pointerId
      target.dragging = true
      x = e.clientX
      y = e.clientY
      canvas.setPointerCapture(id)
    }
    function move(e: PointerEvent) {
      if (id !== e.pointerId) return
      target.yaw = MathUtils.clamp(((x - e.clientX) * 6.4) / canvas.clientWidth, -Math.PI, Math.PI)
      target.pitch = MathUtils.clamp(((y - e.clientY) * 3.1) / canvas.clientHeight, -1.37, 1.25)
    }
    function reset() {
      if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
      id = undefined
      target.dragging = false
      target.yaw = target.pitch = 0
    }
    function end(e: PointerEvent) {
      if (e.pointerId === id) reset()
    }
    function astern(e: KeyboardEvent) {
      if (e.code === 'KeyQ' && !e.repeat && useSession.getState().phase === 'running') {
        target.yaw = target.yaw === Math.PI ? 0 : Math.PI
        target.pitch = target.yaw ? -0.21 : 0
      }
    }
    const unsubscribe = useSession.subscribe((state, previous) => {
      if (state.phase !== previous.phase || state.journey !== previous.journey) reset()
    })
    window.addEventListener('keydown', astern)
    canvas.addEventListener('pointerdown', start)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('lostpointercapture', end)
    window.addEventListener('blur', reset)
    return () => {
      reset()
      unsubscribe()
      window.removeEventListener('keydown', astern)
      canvas.removeEventListener('pointerdown', start)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('lostpointercapture', end)
      window.removeEventListener('blur', reset)
    }
  }, [canvas])
  useFrame((_, dt) => {
    const target = look.current
    const k = target.yaw || target.pitch ? 14 : 5.2
    const guided = boat.pilot && !target.dragging && target.yaw === 0
    const glance = guided ? scenicLook(boat) : 0
    camera.rotation.set(
      MathUtils.damp(
        camera.rotation.x,
        target.pitch +
          (useSession.getState().phase === 'ready' ? 0.014 : -0.025) +
          Math.abs(glance) * 0.059,
        k,
        dt,
      ),
      MathUtils.damp(camera.rotation.y, guided ? glance : target.yaw, guided ? 1.48 : k, dt),
      0,
      'YXZ',
    )
  }, -2)
  return <group ref={seat} position={[0, 1.62, 0.86]} />
}
