import { create } from 'zustand'
import { boat, keys, freshVoyage, advance } from './simulation'

let lastTick = 0
// Account for the exact duration of each input, even when keydown and
// keyup both arrive between two renders. Pause excludes background time.
export function synchronize() {
  const now = performance.now()
  if (useSession.getState().phase === 'running') advance(boat, keys, (now - lastTick) * 0.001)
  lastTick = now
}
export function input(code: string, pressed: boolean) {
  synchronize()
  if (pressed) keys.add(code)
  else keys.delete(code)
}

type Phase = 'ready' | 'running' | 'paused'
interface Session {
  loaded: boolean
  phase: Phase
  help: boolean
  journey: number
  start: () => void
  pause: () => void
  resume: () => void
  home: () => void
  guide: (help: boolean) => void
}

export const useSession = create<Session>((set, get) => ({
  loaded: false,
  phase: 'ready',
  help: false,
  journey: 0,
  start: () => {
    keys.clear()
    lastTick = performance.now()
    Object.assign(boat, freshVoyage())
    set({ phase: 'running', help: false, journey: get().journey + 1 })
  },
  pause: () => {
    synchronize()
    keys.clear()
    if (get().phase === 'running') set({ phase: 'paused' })
  },
  resume: () => {
    lastTick = performance.now()
    set({ phase: 'running', help: false })
  },
  home: () => {
    keys.clear()
    Object.assign(boat, freshVoyage())
    set({ phase: 'ready', help: false, journey: get().journey + 1 })
  },
  guide: (help) => {
    if (help) get().pause()
    set({ help })
  },
}))
