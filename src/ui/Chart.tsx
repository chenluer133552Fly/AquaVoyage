import { useEffect, useMemo, useState } from 'react'
import { ArrowUp, MapPin, Navigation, ShipWheel, X } from 'lucide-react'
import { boat } from '../game/simulation'
import { useSession } from '../game/session'
import { shores, moorings, pierSections, lanes, marks } from '../game/world'
import { routes, helmError } from '../game/itinerary'
import { direction, distance, sights, type Sight, type Point } from '../game/sights'
import { course, clearLine, length, vicinity } from '../game/navigation'
import './chart.css'

const metric = (m: number) => (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(2) + ' km')
const number = (i: number) => String(i + 1).padStart(2, '0')
function areaOfInterest() {
  const left = Math.min(-548, boat.x - 91),
    top = Math.min(-1015, boat.z - 91)
  return [left, top, Math.max(738, boat.x + 91) - left, Math.max(620, boat.z + 91) - top].join(' ')
}

export function Chart() {
  const { visit, goal, navigate, atlas } = useSession()
  const [site, select] = useState(goal ?? vicinity(boat).site)
  const path = useMemo(() => course(boat, site.view), [site])
  const already = distance(boat, site.view) < 18
  return (
    <div className="overlay atlas">
      <section role="dialog" aria-modal="true" aria-label="景点地图" className="chart">
        <header>
          <div>
            <small>LAKE COMO</small>
            <h2>景点地图</h2>
          </div>
          <button onClick={atlas} aria-label="关闭地图" className="round">
            <X />
          </button>
        </header>
        <div className="sites">
          {sights.map((p, i) => (
            <button key={p.id} aria-pressed={site === p} onClick={() => select(p)}>
              <b>{number(i)}</b>
              <span>
                {p.name}
                <small>{p.italian}</small>
              </span>
              <em>{metric(distance(boat, p.view))}</em>
            </button>
          ))}
        </div>
        <div className="preview">
          <svg
            viewBox={areaOfInterest()}
            preserveAspectRatio="xMidYMid meet"
            aria-label="沿湖航线示意图"
          >
            <defs>
              <pattern id="graticule" patternUnits="userSpaceOnUse" width="100" height="100">
                <path d="M100 0H0V100" stroke="#b9f6fa" strokeWidth="3" fill="none" opacity=".1" />
              </pattern>
            </defs>
            <rect x="-3000" y="-3000" width="6000" height="6000" fill="url(#graticule)" />
            {shores.map((s) => (
              <ellipse
                key={s.x}
                cx={s.x}
                cy={s.z}
                rx={s.rx}
                ry={s.rz}
                fill="#396969"
                stroke="#84aaa0"
                strokeWidth={4}
              />
            ))}
            {shores.map((s) => (
              <ellipse key={s.x} cx={s.x} cy={s.z} rx={s.rx * 0.81} ry={s.rz * 0.81} fill="#315e60" />
            ))}
            {moorings.map((p) => (
              <circle key={p.x} cx={p.x} cy={p.z} r="10" fill="#80b6c5" />
            ))}
            {pierSections.map(([l, r, b, f]) => (
              <rect key={l} x={l} width={r - l} y={b} height={f - b} fill="#c8ba96" />
            ))}
            <polyline
              points={tourLines[boat.route]}
              stroke="#82e4db"
              strokeWidth="6"
              opacity=".74"
              fill="none"
            />
            <text x="-389" y="-896" fill="#fff" fontSize="41">
              北湾码头
            </text>
            <polyline
              points={[boat, ...path].map((p) => p.x + ',' + p.z).join(' ')}
              fill="none"
              stroke="#ffe5a6"
              strokeWidth="7"
              strokeDasharray="14 11"
            />
            <circle
              cx={site.view.x}
              cy={site.view.z}
              r="14"
              fill="none"
              stroke="#ffe2aa"
              strokeWidth="6"
            />
            {sights.map((p, i) => (
              <g
                onClick={() => select(p)}
                key={p.id}
                transform={'translate(' + p.x + ' ' + p.z + ')'}
                style={{ cursor: 'pointer' }}
              >
                <circle
                  r="44"
                  fill={site === p ? '#ffdc98' : '#10384e'}
                  stroke={site === p ? '#fff3cd' : '#9bbec2'}
                  strokeWidth="5"
                />
                <text fontSize="43" y="15" textAnchor="middle" fill={site === p ? '#14364b' : 'white'}>
                  {number(i)}
                </text>
              </g>
            ))}
            <path
              d="M0 -35 L24 28 L0 15 L-24 28 Z"
              transform={
                'translate(' +
                boat.x +
                ' ' +
                boat.z +
                ') rotate(' +
                (-boat.heading * 180) / Math.PI +
                ')'
              }
              fill="#fff"
              stroke="#0a3245"
              strokeWidth="5"
            />
          </svg>
          <article>
            <h3>{site.italian}</h3>
            <p>{site.detail}</p>
          </article>
        </div>
        <footer>
          <span>
            {already
              ? '已到观景位'
              : path.length
                ? '建议航程 ' + metric(length(boat, path))
                : '请先驶离岸边'}
          </span>
          <button disabled={!path.length || already} onClick={() => navigate(site)}>
            <Navigation />
            开始导航
          </button>
          <button className="visit" onClick={() => visit(site)}>
            <ShipWheel />
            直达观景位
          </button>
        </footer>
      </section>
    </div>
  )
}

function Guidance({ site }: { site: Sight }) {
  const navigate = useSession((s) => s.navigate)
  const [path, setPath] = useState<Point[]>(() => course(boat, site.view))
  useEffect(() => {
    const id = window.setInterval(() => {
      if (distance(boat, site.view) < 18) {
        navigate()
        return
      }
      setPath((previous) => {
        if (!previous.length || !clearLine(boat, previous[0])) return course(boat, site.view)
        if (previous.length > 1 && clearLine(boat, previous[1])) return previous.slice(1)
        return previous
      })
    }, 500)
    return () => window.clearInterval(id)
  }, [site, navigate])
  return (
    <div className="guidance">
      {path.length ? (
        <>
          <ArrowUp
            style={{ transform: 'rotate(' + (boat.heading - direction(boat, path[0])) + 'rad)' }}
          />
          {site.name}
          <b>{metric(length(boat, path))}</b>
        </>
      ) : (
        '请先驶离岸边'
      )}
      <button onClick={() => navigate()} aria-label="结束导航">
        <X />
      </button>
    </div>
  )
}
function Introduction({ site }: { site: Sight }) {
  const [visible, show] = useState(true)
  useEffect(() => {
    const id = window.setTimeout(() => show(false), 8500)
    return () => window.clearTimeout(id)
  }, [])
  return (
    <button className="discovery" onClick={() => show(!visible)}>
      <span>
        <MapPin />
        {site.name}
        <i>{site.italian}</i>
      </span>
      {visible && <small>{site.detail}</small>}
    </button>
  )
}
const line = (tour: Point[]) => tour.map((p) => p.x + ',' + p.z).join(' ')
const tourLines = { west: line(routes.west), east: line(routes.east) }
function Compass() {
  const atlas = useSession((s) => s.atlas)
  const x = boat.x,
    z = boat.z
  const rotation = (boat.heading * 180) / Math.PI
  return (
    <button className="coast-radar" onClick={atlas} title="打开景点地图" aria-label="实时航行小地图">
      <svg viewBox="-190 -190 380 380" aria-hidden>
        <g transform={`rotate(${rotation}) translate(${-x} ${-z})`}>
          {shores.map((s, i) => (
            <ellipse
              key={i}
              cx={s.x}
              cy={s.z}
              rx={s.rx}
              ry={s.rz}
              fill="#6c9982"
              stroke="#bed4a7"
              strokeWidth="2.4"
            />
          ))}
          {pierSections.map(([l, r, b, f]) => (
            <rect key={l} x={l} width={r - l} y={b} height={f - b} fill="#c8ba96" />
          ))}
          {moorings.map((p) => (
            <circle key={p.x} cx={p.x} cy={p.z} r="5" fill="#fff" />
          ))}
          {marks.map(([x, z], i) => (
            <circle key={i} cx={x} cy={z} r="5" fill={i % 2 ? '#ff7c5b' : '#72f5b5'} />
          ))}
          {lanes.map((lane, i) => (
            <circle
              key={i}
              cx={lane.x + lane.rx * Math.cos(boat.ferries[i])}
              cy={lane.z + lane.rz * Math.sin(boat.ferries[i])}
              r="9"
              fill="#fff"
            />
          ))}
          {boat.leg > 0 && (
            <polyline
              points={tourLines[boat.route]}
              stroke="#fbd18b"
              strokeWidth="5"
              strokeDasharray="11 7"
              fill="none"
            />
          )}
          {sights.map((s) => (
            <circle
              key={s.id}
              cx={s.x}
              cy={s.z}
              r="10"
              fill="#ffca76"
              stroke="#294e4d"
              strokeWidth="3"
            />
          ))}
        </g>
        <circle r="105" fill="none" stroke="#ffffff49" strokeWidth="1.5" strokeDasharray="8 7" />
        <path d="M0 -28L16 19 0 11 -16 19Z" fill="white" stroke="#0b3848" strokeWidth="3" />
      </svg>
    </button>
  )
}
function TourCue() {
  const { cruise, atlas } = useSession()
  const target = routes[boat.route][boat.leg]
  if (boat.elapsed < boat.hintUntil)
    return (
      <button className="guidance tour-cue" onClick={atlas}>
        {boat.pilotHint}
      </button>
    )
  if (!boat.leg) return null
  if (!target)
    return (
      <button className="guidance tour-cue" onClick={atlas}>
        抵达{boat.route === 'west' ? '内索' : '莱科'} · 探索其他湖区
      </button>
    )
  return (
    <div className="guidance tour-cue">
      <ArrowUp style={{ transform: 'rotate(' + -helmError(boat) + 'rad)' }} />
      {target.name}
      <b>{metric(distance(boat, target))}</b>
      <button onClick={cruise} title="切换辅助驾驶 · R">
        <kbd>R</kbd>
        {boat.pilot ? '接手驾驶' : '巡航'}
      </button>
      {!boat.pilot && (
        <button
          aria-label="隐藏沿湖路线"
          onClick={() => {
            boat.leg = 0
          }}
        >
          <X />
        </button>
      )}
    </div>
  )
}
export function Navigator({ local }: { local: ReturnType<typeof vicinity> }) {
  const goal = useSession((s) => s.goal)
  return (
    <>
      <Compass />
      {goal ? <Guidance key={goal.id} site={goal} /> : <TourCue />}
      {local.close && <Introduction key={local.site.id} site={local.site} />}
    </>
  )
}
