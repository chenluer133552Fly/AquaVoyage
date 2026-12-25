import { useEffect, useState, type ReactNode } from 'react'
import {
  ArrowLeft,
  Clock3,
  Keyboard,
  MapPin,
  Map as ChartIcon,
  Maximize,
  Minimize,
  Mouse,
  Pause,
  Play,
  RotateCcw,
  Route,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { boat, keys, topSpeed } from '../game/simulation'
import { input, synchronize, useSession } from '../game/session'
import { Chart, Navigator } from './Chart'
import { vicinity } from '../game/navigation'
import { routes } from '../game/itinerary'
import '@fontsource/marcellus/latin-400.css'
import './hud.css'

const directions = [
  ['KeyW', '前进'],
  ['KeyS', '后退'],
  ['KeyA', '左转'],
  ['KeyD', '右转'],
]
const bindings = [
  ['W / S', '前进 / 后退'],
  ['A / D', '左转 / 右转'],
  ['Shift', '按住加速'],
  ['R', '沿湖巡航 / 接手驾驶'],
  ['Space', '减速'],
  ['鼠标拖动', '环顾四周，松开回正'],
  ['Q', '回望船尾 / 正视船头'],
  ['Esc / P', '暂停 / 继续'],
  ['T / V', '晴天或黄昏 / 静音'],
  ['M', '景点地图与导航'],
]

function Crest() {
  return (
    <svg
      aria-hidden
      className="crest"
      viewBox="0 0 116 52"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 35 16-14 8 6L41 13l6 5L59 3l20 23 8-7 15 12 11 4M29 34l18-16m14-13-6 14 6-2 7 10-3-11m9 16 5-6m-51 0-8 7m67-13-3 9 4-2 8 6" />
      <path d="M14 37q9-4 18 0t18 0 18 0 18 0 17 0M29 43q7 3 15 0t15 0 15 0 14 0M47 49q6-2 12 0t12-1" />
    </svg>
  )
}

function RoundButton({
  label,
  click,
  children,
}: {
  label: string
  click: () => void
  children: ReactNode
}) {
  return (
    <button
      aria-label={label}
      title={label}
      className="round"
      onClick={(e) => {
        e.currentTarget.blur()
        click()
      }}
    >
      {children}
    </button>
  )
}

function Fullscreen() {
  const [full, set] = useState(!!document.fullscreenElement)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const update = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])
  if (!document.fullscreenEnabled) return null
  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setFailed(true)
      window.setTimeout(() => setFailed(false), 3000)
    }
  }
  return (
    <>
      <RoundButton label={full ? '退出全屏' : '全屏'} click={toggle}>
        {full ? <Minimize /> : <Maximize />}
      </RoundButton>
      {failed && (
        <span className="notice" role="status">
          可按 F11 切换全屏
        </span>
      )}
    </>
  )
}

function Weather() {
  const { dusk, changeLight } = useSession()
  return (
    <button title="切换光照 · T" aria-label={dusk ? '切换晴天' : '切换黄昏'} onClick={changeLight}>
      {dusk ? (
        <>
          <Sunset />
          黄昏
        </>
      ) : (
        <>
          <Sun />
          晴朗 24°C
        </>
      )}
    </button>
  )
}
function Sound() {
  const { muted, mute } = useSession()
  return (
    <RoundButton label={muted ? '打开声音' : '静音'} click={mute}>
      {muted ? <VolumeX /> : <Volume2 />}
    </RoundButton>
  )
}
function Menu() {
  const { phase, help, start, home, guide, resume, loaded, route, chooseRoute } = useSession()
  if (useSession((s) => s.chart)) return <Chart />
  if (help)
    return (
      <div className="overlay">
        <section className="guide" role="dialog" aria-modal="true" aria-labelledby="guide-title">
          <RoundButton label="关闭" click={() => guide(false)}>
            <X />
          </RoundButton>
          <h2 id="guide-title">操作指南</h2>
          {bindings.map(([key, action]) => (
            <div className="binding" key={key}>
              <kbd>{key}</kbd>
              <span>{action}</span>
            </div>
          ))}
          <button className="primary" onClick={() => guide(false)}>
            知道了
          </button>
        </section>
      </div>
    )
  if (phase === 'paused')
    return (
      <div className="overlay">
        <section role="dialog" aria-modal="true" aria-label="航行已暂停" className="pause-menu">
          <Crest />
          <h2>航行已暂停</h2>
          <button className="primary" onClick={resume}>
            <Play fill="currentColor" />
            继续航行
          </button>
          <button className="outline" onClick={() => start()}>
            <RotateCcw />
            重新开始
          </button>
          <div className="menu-more">
            <button onClick={home}>
              <ArrowLeft />
              返回首页
            </button>
            <button onClick={() => guide(true)}>
              <Keyboard />
              操作指南
            </button>
          </div>
        </section>
      </div>
    )
  if (phase !== 'ready') return null
  return (
    <div className="cover">
      <div className="corner location">
        <MapPin />
        北湾码头
        <i />
        <Weather />
      </div>
      <div className="corner actions">
        <MapButton />
        <RoundButton label="操作指南" click={() => guide(true)}>
          <Keyboard />
        </RoundButton>
        <Fullscreen />
      </div>
      <div className="identity">
        <Crest />
        <h1>LAKE COMO</h1>
        <div className="subtitle">
          <i />
          意大利 · 科莫湖
          <i />
        </div>
      </div>
      <div className="start">
        <button className="primary" onClick={() => start()} disabled={!loaded}>
          {loaded ? (
            <>
              <Play fill="currentColor" />
              自由驾驶
            </>
          ) : (
            '正在载入…'
          )}
        </button>
        <button className="outline tour-start" onClick={() => start(true)} disabled={!loaded}>
          <Route />
          沿湖巡航
        </button>
        <div className="route-picker" role="group" aria-label="选择航线">
          <button aria-pressed={route === 'west'} onClick={() => chooseRoute('west')}>
            西线 · 贝拉焦与半岛
          </button>
          <button aria-pressed={route === 'east'} onClick={() => chooseRoute('east')}>
            东线 · 瓦伦纳与石桥
          </button>
        </div>
      </div>
      <button className="bottom-hint" onClick={() => guide(true)}>
        <span className="mini-keys">
          {['W', 'A', 'S', 'D'].map((k) => (
            <kbd key={k}>{k}</kbd>
          ))}
        </span>
        驾驶
        <i />
        <Mouse />
        拖动环顾
      </button>
    </div>
  )
}

function MapButton() {
  const atlas = useSession((s) => s.atlas)
  return (
    <button className="map-trigger" onClick={atlas} title="景点地图 · M" aria-label="景点地图">
      <ChartIcon />
      <span>景点地图</span>
    </button>
  )
}
function region(x: number, z: number) {
  if (Math.abs(x) < 110 && z < -815 && z > -1015) return '北湾码头'
  if (z < -795) return '北部湖区'
  if (z > 260) return '南部湖区'
  if (x < -175) return '梅纳焦'
  if (x > 115) return '瓦伦纳'
  return z < -405 ? '北湾水道' : z < -245 ? '中央湖区' : '贝拉焦'
}
function clock(seconds: number) {
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':')
}

function telemetry() {
  const focus = boat.pilot ? routes[boat.route][boat.leg]?.look : undefined
  const local = vicinity(boat, useSession.getState().goal ?? focus)
  const speed = Math.abs(boat.speed)
  const state =
    boat.contact > 0
      ? '接近障碍'
      : boat.pilot
        ? '巡航中'
        : speed < 0.05
          ? '静止'
          : keys.has('Space')
            ? '减速中'
            : boat.speed < 0
              ? '倒航中'
              : keys.has('KeyW')
                ? keys.has('ShiftLeft') || keys.has('ShiftRight')
                  ? '加速中'
                  : '航行中'
                : '滑行中'
  return {
    area: local.close || local.range < 214 ? local.site.area : region(boat.x, boat.z),
    local,
    speed: (speed * 3.6).toFixed(1),
    ratio: speed / topSpeed,
    state,
    distance:
      boat.distance < 1000
        ? Math.floor(boat.distance) + ' m'
        : (boat.distance / 1000).toFixed(2) + ' km',
    time: clock(boat.elapsed),
    held: new Set(keys),
  }
}

function Dials() {
  const [data, read] = useState(telemetry)
  const pause = useSession((s) => s.pause)
  useEffect(() => {
    const id = window.setInterval(() => {
      synchronize()
      read(telemetry())
    }, 100)
    return () => window.clearInterval(id)
  }, [])
  return (
    <div className="instruments">
      <div className="port">
        <div className="wordmark">LAKE COMO</div>
        <div className="location">
          <MapPin />
          {data.area}
          <i />
          <Weather />
        </div>
      </div>
      <div className="corner actions">
        <div className="trip">
          <span title="航行距离">
            <Route />
            {data.distance}
          </span>
          <span title="航行时间">
            <Clock3 />
            {data.time}
          </span>
        </div>
        <MapButton />
        <Sound />
        <RoundButton label="暂停" click={pause}>
          <Pause fill="currentColor" />
        </RoundButton>
      </div>
      <Navigator local={data.local} />
      <div className="helm">
        {directions
          .concat([
            ['ShiftLeft', '加速'],
            ['Space', '减速'],
          ])
          .map(([code, name]) => (
            <button
              key={code}
              data-pressed={data.held.has(code) || (code === 'ShiftLeft' && data.held.has('ShiftRight'))}
              onPointerDown={(e) => {
                e.preventDefault()
                e.currentTarget.setPointerCapture(e.pointerId)
                input(code, true)
              }}
              onLostPointerCapture={() => input(code, false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              <kbd>{code.replace('Key', '').replace('Left', '')}</kbd>
              {name}
            </button>
          ))}
      </div>
      <div className="speedometer">
        <svg viewBox="0 0 166 125" aria-hidden>
          <path id="sweep" d="M 20 112 A 71 71 0 1 1 146 112" pathLength="100" fill="none" />
          <use href="#sweep" stroke="#ffffff57" strokeWidth="3" />
          <use
            href="#sweep"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray={data.ratio * 100 + ' 100'}
          />
          {Array.from({ length: 25 }, (_, i) => (
            <path
              key={i}
              d={i % 4 ? 'M83 17v4' : 'M83 16v8'}
              stroke="currentColor"
              opacity={i % 4 ? 0.6 : 1}
              transform={'rotate(' + (i * 9.75 - 117) + ' 83 79)'}
            />
          ))}
        </svg>
        <div className="readout">{data.speed}</div>
        <small>km/h</small>
        <span>{data.state}</span>
      </div>
    </div>
  )
}
export function GameHUD() {
  const phase = useSession((s) => s.phase)
  return (
    <div className="hud">
      {phase === 'running' && <Dials />}
      <Menu />
    </div>
  )
}
