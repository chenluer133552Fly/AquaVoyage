import { useEffect, useMemo, useState } from 'react'
import { ArrowUp, MapPin, Navigation, ShipWheel, X } from 'lucide-react'
import { boat } from '../game/simulation'
import { useSession } from '../game/session'
import { shores, moorings } from '../game/world'
import { direction, distance, sights, type Sight, type Point } from '../game/sights'
import { course, clearLine, length, vicinity } from '../game/navigation'
import './chart.css'

const metric = (m: number) => (m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(2) + ' km')
const number = (i: number) => String(i + 1).padStart(2, '0')
function areaOfInterest() {
  const left = Math.min(-548, boat.x - 91),
    top = Math.min(-679, boat.z - 91)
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
export function Navigator({ local }: { local: ReturnType<typeof vicinity> }) {
  const goal = useSession((s) => s.goal)
  return (
    <>
      {goal && <Guidance key={goal.id} site={goal} />}
      {local.close && <Introduction key={local.site.id} site={local.site} />}
    </>
  )
}
