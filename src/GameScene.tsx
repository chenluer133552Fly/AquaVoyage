import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Mountains } from './scene/Mountains'
import { Water } from './scene/Water'
import { GameControls } from './game/GameControls'
import { Wake } from './scene/Wake'
import { Vegetation } from './scene/Vegetation'
import { Buildings } from './scene/Buildings'
import { Landmarks } from './scene/landmarks/Landmarks'
import { Daylight } from './scene/Daylight'
import { Sailboats } from './scene/Sailboats'
import { GameHUD } from './ui/GameHUD'
import { Ambience } from './game/Ambience'
import { Ferries } from './scene/Ferries'
import { useSession } from './game/session'

export function GameScene() {
  const paused = useSession((s) => s.phase === 'paused')
  return (
    <main style={{ height: '100dvh', width: '100%', overflow: 'hidden' }}>
      <Canvas
        flat
        frameloop={paused ? 'demand' : 'always'}
        shadows="soft"
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.62, 0], rotation: [0, 0, 0], fov: 51, near: 0.045, far: 5200 }}
        gl={{ antialias: true, powerPreference: 'high-performance', alpha: false }}
      >
        <color attach="background" args={['#95ccef']} />
        <Daylight />
        <Suspense fallback={null}>
          <Mountains />
          <Vegetation />
          <Buildings />
          <Landmarks />
          <Sailboats />
          <Ferries />
          <Water />
          <GameControls />
          <Wake />
        </Suspense>
      </Canvas>
      <GameHUD />
      <Ambience />
    </main>
  )
}
