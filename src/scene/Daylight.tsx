import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { boat } from '../game/simulation'

// Restrict the shadow frustum to the vessel, so its rails and fittings
// cast detailed moving shadows without a lake-wide shadow map.
export function Daylight() {
  const light = useRef<THREE.DirectionalLight>(null!)
  const target = useMemo(() => new THREE.Object3D(), [])
  const gl = useThree((s) => s.gl)
  useLayoutEffect(() => {
    light.current.shadow.camera.layers.set(1)
    gl.shadowMap.autoUpdate = false
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])
  const shadowTimer = useRef(0)
  useFrame((_, dt) => {
    shadowTimer.current -= dt
    if (shadowTimer.current > 0 && Math.abs(boat.speed) < 0.15) return
    shadowTimer.current = 1 / 30
    light.current.position.set(boat.x + 7, 10, boat.z + 3)
    target.position.set(boat.x, 0, boat.z)
    gl.shadowMap.needsUpdate = true
  }, -0.5)
  return (
    <>
      <hemisphereLight color="#f2f8ff" groundColor="#b8b4aa" intensity={1.67} />
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color="#fff0d9"
        intensity={2.5}
        castShadow
        shadow-mapSize={[768, 768]}
        shadow-bias={-0.00024}
        shadow-normalBias={0.005}
        shadow-camera-near={5}
        shadow-camera-far={20}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-left={-4}
        shadow-camera-right={4}
      />
    </>
  )
}
