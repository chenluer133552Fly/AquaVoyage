import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { boat } from '../game/simulation'
import { useSession } from '../game/session'

// Restrict the shadow frustum to the vessel, so its rails and fittings
// cast detailed moving shadows without a lake-wide shadow map.
export function Daylight() {
  const dusk = useSession((s) => s.dusk)
  const light = useRef<THREE.DirectionalLight>(null!)
  const target = useMemo(() => new THREE.Object3D(), [])
  const landscape = useRef<THREE.DirectionalLight>(null!)
  const center = useMemo(() => new THREE.Object3D(), [])
  const gl = useThree((s) => s.gl)
  useLayoutEffect(() => {
    light.current.shadow.autoUpdate = false
    landscape.current.shadow.autoUpdate = false
    landscape.current.shadow.needsUpdate = true
    gl.shadowMap.autoUpdate = false
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl, dusk])
  const shadowTimer = useRef(0)
  useFrame(() => {
    // The islands do not move. Redraw their shadow atlas only after
    // crossing a grid cell, keeping it stable under head movement.
    const x = Math.round(boat.x / 96) * 96,
      z = Math.round(boat.z / 96) * 96
    if (center.position.x !== x || center.position.z !== z) {
      center.position.set(x, 0, z)
      landscape.current.position.set(x + 235, 365, z + 120)
      landscape.current.shadow.needsUpdate = true
      gl.shadowMap.needsUpdate = true
    }
  }, -1.5)
  // Update the moving vessel after the mirror pass, whose camera excludes
  // the vessel layer. Otherwise the mirror consumes the update with an empty map.
  useFrame((_, dt) => {
    shadowTimer.current -= dt
    if (
      shadowTimer.current > 0 &&
      Math.abs(boat.speed) < 0.15 &&
      Math.abs(target.position.x - boat.x) < 0.2 &&
      Math.abs(target.position.z - boat.z) < 0.2
    )
      return
    shadowTimer.current = 1 / 30
    light.current.position.set(boat.x + 7, 10, boat.z + 3)
    target.position.set(boat.x, 0, boat.z)
    light.current.shadow.needsUpdate = true
    gl.shadowMap.needsUpdate = true
  }, -0.5)
  return (
    <>
      <fogExp2 attach="fog" args={[dusk ? '#c58670' : '#84b3d5', dusk ? 0.00056 : 0.00039]} />
      <hemisphereLight
        color={dusk ? '#bfc8fa' : '#f2f8ff'}
        groundColor={dusk ? '#cc9275' : '#b8b4aa'}
        intensity={dusk ? 1.06 : 1.82}
      />
      <primitive object={center} />
      <directionalLight
        ref={landscape}
        position={[235, 365, 120]}
        target={center}
        intensity={dusk ? 1.41 : 1.98}
        color={dusk ? '#ff9350' : '#ffedd1'}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={40}
        shadow-camera-far={880}
        shadow-camera-top={245}
        shadow-camera-bottom={-245}
        shadow-camera-left={-245}
        shadow-camera-right={245}
        shadow-bias={-0.00027}
        shadow-normalBias={0.22}
      />
      <primitive object={target} />
      <directionalLight
        ref={light}
        target={target}
        color={dusk ? '#ffab6c' : '#fff0d9'}
        intensity={dusk ? 0.72 : 1.02}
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
