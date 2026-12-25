import { create } from 'zustand'
import { direction, type Sight } from './sights'
import { boat, keys, freshVoyage, advance } from './simulation'
import { routes, togglePilot, type RouteId } from './itinerary'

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
  if (pressed) boat.pilot = false
  if (pressed) keys.add(code)
  else keys.delete(code)
}

type Phase = 'ready' | 'running' | 'paused'
interface Session {
  loaded: boolean
  phase: Phase
  help: boolean
  chart: Phase | null
  goal?: Sight
  atlas: () => void
  navigate: (site?: Sight) => void
  dusk: boolean
  muted: boolean
  changeLight: () => void
  mute: () => void
  journey: number
  route: RouteId
  chooseRoute: (route: RouteId) => void
  start: (assisted?: boolean) => void
  cruise: () => void
  visit: (site: Sight) => void
  pause: () => void
  resume: () => void
  home: () => void
  guide: (help: boolean) => void
}

export const useSession = create<Session>((set, get) => ({
  loaded: false,
  chart: null,
  atlas: () => {
    const { chart, phase } = get()
    if (chart) {
      lastTick = performance.now()
      set({ chart: null, phase: chart })
    } else if (get().loaded && !get().help) {
      get().pause()
      set({ chart: phase })
    }
  },
  navigate: (goal) => {
    boat.pilot = false
    boat.hintUntil = 0
    if (goal) boat.leg = 0
    lastTick = performance.now()
    keys.clear()
    set({ phase: 'running', chart: null, goal })
  },
  dusk: false,
  muted: false,
  changeLight: () => set({ dusk: !get().dusk }),
  mute: () => set({ muted: !get().muted }),
  phase: 'ready',
  help: false,
  journey: 0,
  route: 'west',
  chooseRoute: (route) => {
    if (get().phase !== 'ready') return
    boat.route = route
    set({ route })
  },
  visit: (site) => {
    keys.clear()
    lastTick = performance.now()
    const { elapsed, distance } = boat
    const route = routes.east.some((gate) => gate.look === site) ? 'east' : 'west'
    Object.assign(boat, freshVoyage(), site.view, {
      route,
      leg: 0,
      elapsed,
      distance,
      heading: direction(site.view, site),
    })
    set({
      route,
      phase: 'running',
      help: false,
      chart: null,
      goal: undefined,
      journey: get().journey + 1,
    })
  },
  cruise: () => {
    synchronize()
    if (get().phase !== 'running' || get().goal) return
    boat.hintUntil = 0
    if (!keys.size && !boat.contact) {
      const wasPiloting = boat.pilot
      togglePilot(boat)
      if (boat.pilot || wasPiloting) return
    }
    boat.pilotHint = keys.size
      ? '松开驾驶按键后再按 R'
      : boat.contact
        ? '先驶离障碍物'
        : '驶近地图上的青色航线后再按 R'
    boat.hintUntil = boat.elapsed + 3
  },
  start: (assisted = false) => {
    keys.clear()
    lastTick = performance.now()
    Object.assign(boat, freshVoyage(), { pilot: assisted, route: get().route })
    set({ phase: 'running', help: false, chart: null, goal: undefined, journey: get().journey + 1 })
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
    Object.assign(boat, freshVoyage(), { route: get().route })
    set({ phase: 'ready', help: false, chart: null, goal: undefined, journey: get().journey + 1 })
  },
  guide: (help) => {
    if (help) get().pause()
    set({ help })
  },
}))
