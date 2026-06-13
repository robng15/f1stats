import { useState, useEffect } from 'react'
import './index.css'
import f1Logo from './assets/formula-1-official-white-logo-hd-transparent.png'

const BASE = '/api'

const FLAGS = {
  'Argentina': '🇦🇷', 'Australia': '🇦🇺', 'Austria': '🇦🇹', 'Azerbaijan': '🇦🇿',
  'Bahrain': '🇧🇭', 'Bahrein': '🇧🇭', 'Belgium': '🇧🇪', 'Brazil': '🇧🇷',
  'Canada': '🇨🇦', 'China': '🇨🇳', 'Denmark': '🇩🇰', 'Finland': '🇫🇮',
  'France': '🇫🇷', 'Germany': '🇩🇪', 'Great Britain': '🇬🇧', 'Hungary': '🇭🇺',
  'India': '🇮🇳', 'Italy': '🇮🇹', 'Japan': '🇯🇵', 'Mexico': '🇲🇽',
  'Monaco': '🇲🇨', 'Netherlands': '🇳🇱', 'New Zealand': '🇳🇿', 'Poland': '🇵🇱',
  'Portugal': '🇵🇹', 'Qatar': '🇶🇦', 'Russia': '🇷🇺', 'Saudi Arabia': '🇸🇦',
  'Singapore': '🇸🇬', 'Spain': '🇪🇸', 'Sweden': '🇸🇪', 'Switzerland': '🇨🇭',
  'Thailand': '🇹🇭', 'Turkey': '🇹🇷', 'United Arab Emirates': '🇦🇪',
  'United States': '🇺🇸',
}

const flag = country => FLAGS[country] ?? ''

const TEAM_COLORS = {
  red_bull: '#3671C6', mercedes: '#27F4D2', ferrari: '#E8002D', mclaren: '#FF8000',
  aston_martin: '#229971', alpine: '#FF87BC', williams: '#64C4FF', rb: '#6692FF',
  kick_sauber: '#52E252', haas: '#B6BABD', sauber: '#52E252', alphatauri: '#6692FF',
  alfa: '#900000', renault: '#FFF500', racing_point: '#F596C8', force_india: '#F596C8',
  toro_rosso: '#469BFF', lotus_f1: '#FFB800',
}

function teamColor(id) {
  if (!id) return '#888'
  const key = id.toLowerCase().replace(/[^a-z0-9]/g, '_')
  for (const [k, v] of Object.entries(TEAM_COLORS)) {
    if (key.includes(k)) return v
  }
  return '#888'
}

function posClass(p) {
  if (p === 1) return 'pos gold'
  if (p === 2) return 'pos silver'
  if (p === 3) return 'pos bronze'
  return 'pos'
}

function SkeletonRows({ cols, rows = 10 }) {
  return Array.from({ length: rows }).map((_, i) => (
    <tr key={i}>
      {Array.from({ length: cols }).map((_, j) => (
        <td key={j} style={{ padding: '14px' }}>
          <div className="skeleton-bar" style={{ width: j === 0 ? 28 : '80%' }} />
        </td>
      ))}
    </tr>
  ))
}

async function fetchJSON(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

const CURRENT_YEAR = new Date().getFullYear()

function buildYears() {
  const years = []
  for (let y = CURRENT_YEAR; y >= 1950; y--) years.push(y)
  return years
}

// Parse lap time strings like "1:22.091" or "1:19:813" into total seconds
function parseLapTime(str) {
  if (!str) return null
  // Normalise: replace last colon with a dot if no dot present (handles "1:19:813" → "1:19.813")
  const normalised = str.includes('.') ? str : str.replace(/:(\d+)$/, '.$1')
  const parts = normalised.split(':')
  if (parts.length === 2) return parseFloat(parts[0]) * 60 + parseFloat(parts[1])
  if (parts.length === 3) return parseFloat(parts[0]) * 3600 + parseFloat(parts[1]) * 60 + parseFloat(parts[2])
  return null
}

function lapTimeDelta(fastLap, lapRecord) {
  const a = parseLapTime(fastLap)
  const b = parseLapTime(lapRecord)
  if (a == null || b == null) return null
  const diff = a - b
  const sign = diff < 0 ? '-' : '+'
  const abs = Math.abs(diff)
  const secs = Math.floor(abs)
  const ms = Math.round((abs - secs) * 1000)
  return { faster: diff < 0, delta: `${sign}${secs}.${String(ms).padStart(3, '0')}s` }
}

function formatTime(time) {
  if (!time) return '—'
  return time.replace(':00Z', ' UTC')
}

function formatDate(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })
}

// ─── Standings Page ───────────────────────────────────────────────────────────

function StandingsPage({ year, setYear }) {
  const [drivers, setDrivers] = useState(null)
  const [constructors, setConstructors] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    setDrivers(null)
    setConstructors(null)
    setError(null)
    const season = year === CURRENT_YEAR ? 'current' : year
    Promise.all([
      fetchJSON(`${BASE}/${season}/drivers-championship`),
      fetchJSON(`${BASE}/${season}/constructors-championship`),
    ])
      .then(([d, c]) => {
        setDrivers(d.drivers_championship ?? [])
        setConstructors(c.constructors_championship ?? [])
      })
      .catch(err => setError(err.message))
  }, [year])

  return (
    <>
      {error && <div className="error-msg">Failed to load standings: {error}</div>}

      <section className="section">
        <div className="section-title">Driver Championship</div>
        <table className="standings-table">
          <thead>
            <tr>
              <th>#</th><th>Driver</th><th>Team</th>
              <th style={{ textAlign: 'right' }}>Wins</th>
              <th style={{ textAlign: 'right' }}>PTS</th>
            </tr>
          </thead>
          <tbody>
            {!drivers && !error
              ? <SkeletonRows cols={5} />
              : (drivers ?? []).map(d => {
                  const pos = d.position
                  const name = `${d.driver?.name ?? ''} ${d.driver?.surname ?? ''}`.trim()
                  const team = d.teamId ?? '—'
                  const teamDisplay = team.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
                  return (
                    <tr key={d.driverId ?? pos}>
                      <td><span className={posClass(pos)}>{pos}</span></td>
                      <td>
                        <div className="driver-name">{name}</div>
                        <div className="driver-nationality">{flag(d.driver?.nationality)} {d.driver?.nationality}</div>
                      </td>
                      <td><div className="sub-text">{teamDisplay}</div></td>
                      <td className="wins">{d.wins}</td>
                      <td className="points">{d.points}</td>
                    </tr>
                  )
                })
            }
          </tbody>
        </table>
      </section>

      <section className="section">
        <div className="section-title">Constructor Championship</div>
        <table className="standings-table">
          <thead>
            <tr>
              <th>#</th><th>Constructor</th><th>Nationality</th>
              <th style={{ textAlign: 'right' }}>Wins</th>
              <th style={{ textAlign: 'right' }}>PTS</th>
            </tr>
          </thead>
          <tbody>
            {!constructors && !error
              ? <SkeletonRows cols={5} />
              : (constructors ?? []).map(c => {
                  const pos = c.position
                  const name = c.team?.teamName ?? c.teamId
                  const nationality = c.team?.country ?? '—'
                  return (
                    <tr key={c.teamId ?? pos}>
                      <td><span className={posClass(pos)}>{pos}</span></td>
                      <td>
                        <div className="constructor-cell">
                          <span className="team-color-dot" style={{ background: teamColor(c.teamId) }} />
                          {name}
                        </div>
                      </td>
                      <td><div className="sub-text">{flag(nationality)} {nationality}</div></td>
                      <td className="wins">{c.wins}</td>
                      <td className="points">{c.points}</td>
                    </tr>
                  )
                })
            }
          </tbody>
        </table>
      </section>
    </>
  )
}

// ─── Race Details Page ────────────────────────────────────────────────────────

function RaceDetailsPage({ year }) {
  const [races, setRaces] = useState(null)
  const [round, setRound] = useState(null)
  const [race, setRace] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Load season race list when year changes
  useEffect(() => {
    setRaces(null)
    setRound(null)
    setRace(null)
    setError(null)
    fetchJSON(`${BASE}/${year}`)
      .then(d => {
        const list = d.races ?? []
        setRaces(list)
        // Default to last completed race (latest round with a winner)
        const completed = list.filter(r => r.winner?.driverId)
        const defaultRound = completed.length ? completed[completed.length - 1].round : list[0]?.round
        setRound(defaultRound ?? null)
      })
      .catch(err => setError(err.message))
  }, [year])

  // Load race detail when round changes
  useEffect(() => {
    if (!round) return
    setRace(null)
    setLoading(true)
    fetchJSON(`${BASE}/${year}/${round}`)
      .then(d => { setRace(d.race?.[0] ?? null); setLoading(false) })
      .catch(err => { setError(err.message); setLoading(false) })
  }, [year, round])

  const scheduleRows = race ? [
    { label: 'FP1', ...race.schedule.fp1 },
    { label: 'FP2', ...race.schedule.fp2 },
    { label: 'FP3', ...race.schedule.fp3 },
    race.schedule.sprintQualy?.date ? { label: 'Sprint Qualifying', ...race.schedule.sprintQualy } : null,
    race.schedule.sprintRace?.date ? { label: 'Sprint Race', ...race.schedule.sprintRace } : null,
    { label: 'Qualifying', ...race.schedule.qualy },
    { label: 'Race', ...race.schedule.race },
  ].filter(Boolean) : []

  return (
    <>
      {error && <div className="error-msg">Failed to load race data: {error}</div>}

      {/* Race selector */}
      <div className="race-selector-row">
        <select
          className="year-select race-select"
          value={round ?? ''}
          onChange={e => setRound(Number(e.target.value))}
          disabled={!races}
        >
          {!races
            ? <option>Loading races…</option>
            : races.map(r => (
                <option key={r.round} value={r.round}>
                  {r.circuit?.country} — {r.circuit?.city} — {r.circuit?.circuitName} (Round {r.round})
                </option>
              ))
          }
        </select>
      </div>

      {(loading || (!race && !error)) && (
        <div className="detail-skeleton">
          {[120, 80, 200, 100, 160].map((w, i) => (
            <div key={i} className="skeleton-bar" style={{ width: w, height: 16, marginBottom: 14 }} />
          ))}
        </div>
      )}

      {race && (
        <>
          {/* Race header */}
          <section className="section">
            <div className="section-title">Race Info</div>
            <div className="detail-card">
              <div className="detail-race-name">{race.raceName}</div>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Circuit</span>
                  <span className="detail-value">{race.circuit.circuitName}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Location</span>
                  <span className="detail-value">{flag(race.circuit.country)} {race.circuit.city}, {race.circuit.country}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Track Length</span>
                  <span className="detail-value">{race.circuit.circuitLength}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Corners</span>
                  <span className="detail-value">{race.circuit.corners}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Race Laps</span>
                  <span className="detail-value">{race.laps}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Circuit Lap Record</span>
                  <span className="detail-value">{race.circuit.lapRecord}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Schedule */}
          <section className="section">
            <div className="section-title">Weekend Schedule</div>
            <div className="detail-card">
              <table className="standings-table">
                <thead>
                  <tr>
                    <th>Session</th>
                    <th>Date</th>
                    <th style={{ textAlign: 'right' }}>Time (UTC)</th>
                  </tr>
                </thead>
                <tbody>
                  {scheduleRows.map(s => (
                    <tr key={s.label}>
                      <td>
                        <span className={`session-badge ${s.label === 'Race' ? 'badge-race' : s.label === 'Qualifying' ? 'badge-qualy' : s.label.startsWith('Sprint') ? 'badge-sprint' : 'badge-fp'}`}>
                          {s.label}
                        </span>
                      </td>
                      <td>{formatDate(s.date)}</td>
                      <td style={{ textAlign: 'right', color: '#aaa' }}>{formatTime(s.time)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Winner */}
          {race.winner?.driverId ? (
            <section className="section">
              <div className="section-title">Race Winner</div>
              <div className="detail-card winner-grid">
                <div className="winner-block">
                  <div className="winner-label">Driver</div>
                  <div className="winner-name">{race.winner.name} {race.winner.surname}</div>
                  <div className="winner-meta">
                    {flag(race.winner.country)} {race.winner.country} &nbsp;·&nbsp; #{race.winner.number} &nbsp;·&nbsp; {race.winner.shortName}
                  </div>
                </div>
                <div className="winner-divider" />
                <div className="winner-block">
                  <div className="winner-label">Constructor</div>
                  <div className="winner-name" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="team-color-dot" style={{ background: teamColor(race.teamWinner?.teamId), width: 12, height: 12 }} />
                    {race.teamWinner?.teamName}
                  </div>
                  <div className="winner-meta">
                    {flag(race.teamWinner?.country)} {race.teamWinner?.country}
                    &nbsp;·&nbsp; {race.teamWinner?.constructorsChampionships} constructors' titles
                    &nbsp;·&nbsp; {race.teamWinner?.driversChampionships} drivers' titles
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="section">
              <div className="section-title">Race Winner</div>
              <div className="detail-card" style={{ color: '#888', fontStyle: 'italic' }}>Race not yet held</div>
            </section>
          )}

          {/* Fastest Lap */}
          <section className="section">
            <div className="section-title">Fastest Lap</div>
            <div className="detail-card">
              {race.fast_lap?.fast_lap ? (() => {
                const delta = lapTimeDelta(race.fast_lap.fast_lap, race.circuit.lapRecord)
                return (
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span className="detail-label">Fastest Lap</span>
                      <span className="detail-value fastest-time">
                        {race.fast_lap.fast_lap}
                        <span style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 400 }}>
                          ({race.fast_lap.fast_lap_driver_id?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())})
                        </span>
                      </span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Circuit Lap Record</span>
                      <span className="detail-value" style={{ color: '#888' }}>
                        {race.circuit.lapRecord}
                        {race.circuit.fastestLapDriverId && (
                          <span style={{ fontSize: '0.8rem', fontWeight: 400 }}>
                            ({race.circuit.fastestLapDriverId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}, {race.circuit.fastestLapYear})
                          </span>
                        )}
                      </span>
                    </div>
                    {delta && (
                      <div className="detail-item">
                        <span className="detail-label">vs Lap Record</span>
                        <span className="detail-value" style={{ color: delta.faster ? '#22c55e' : '#ef4444', fontWeight: 700 }}>
                          {delta.delta}
                          <span style={{ fontSize: '0.72rem', marginLeft: 6, opacity: 0.85 }}>
                            {delta.faster ? '★ NEW RECORD' : 'slower'}
                          </span>
                        </span>
                      </div>
                    )}
                    <div className="detail-item">
                      <span className="detail-label">Driver</span>
                      <span className="detail-value">{race.fast_lap.fast_lap_driver_id?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Team</span>
                      <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="team-color-dot" style={{ background: teamColor(race.fast_lap.fast_lap_team_id) }} />
                        {race.fast_lap.fast_lap_team_id?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                      </span>
                    </div>
                  </div>
                )
              })() : (
                <div style={{ color: '#888', fontStyle: 'italic' }}>No fastest lap data yet</div>
              )}
            </div>
          </section>

          <div className="qualifying-note">
            <span className="qualifying-note-icon">ℹ</span>
            Qualifying lap times are not currently available — the free tier of OpenF1 restricts past session data during live weekends, and Ergast is offline. This will be added when a free source becomes available.
          </div>
        </>
      )}
    </>
  )
}

// ─── Tracks Page ─────────────────────────────────────────────────────────────

function formatId(id) {
  return id?.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) ?? '—'
}

function TracksPage() {
  const [circuits, setCircuits] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchJSON(`${BASE}/circuits`)
      .then(d => {
        const list = [...(d.circuits ?? [])].sort((a, b) =>
          a.country.localeCompare(b.country) || a.circuitName.localeCompare(b.circuitName)
        )
        setCircuits(list)
        setSelected(list[0]?.circuitId ?? null)
      })
      .catch(err => setError(err.message))
  }, [])

  const circuit = circuits?.find(c => c.circuitId === selected) ?? null

  return (
    <>
      {error && <div className="error-msg">Failed to load circuits: {error}</div>}

      <div className="race-selector-row">
        <select
          className="year-select race-select"
          value={selected ?? ''}
          onChange={e => setSelected(e.target.value)}
          disabled={!circuits}
        >
          {!circuits
            ? <option>Loading circuits…</option>
            : circuits.map(c => (
                <option key={c.circuitId} value={c.circuitId}>
                  {flag(c.country)} {c.country} — {c.city} — {c.circuitName}
                </option>
              ))
          }
        </select>
      </div>

      {!circuit && !error && (
        <div className="detail-skeleton">
          {[160, 100, 220, 140, 180].map((w, i) => (
            <div key={i} className="skeleton-bar" style={{ width: w, height: 16, marginBottom: 14 }} />
          ))}
        </div>
      )}

      {circuit && (
        <>
          {/* Header */}
          <section className="section">
            <div className="section-title">Circuit</div>
            <div className="detail-card">
              <div className="detail-race-name">{circuit.circuitName}</div>
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Country</span>
                  <span className="detail-value">{flag(circuit.country)} {circuit.country}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">City</span>
                  <span className="detail-value">{circuit.city}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">First F1 Race</span>
                  <span className="detail-value">{circuit.firstParticipationYear}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Track Length</span>
                  <span className="detail-value">{(circuit.circuitLength / 1000).toFixed(3)} km</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Corners</span>
                  <span className="detail-value">{circuit.numberOfCorners}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Wikipedia</span>
                  <span className="detail-value">
                    <a href={circuit.url} target="_blank" rel="noreferrer" className="track-link">
                      Full history ↗
                    </a>
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Lap Record */}
          <section className="section">
            <div className="section-title">Lap Record</div>
            <div className="detail-card">
              <div className="detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Time</span>
                  <span className="detail-value fastest-time">
                    {circuit.lapRecord}
                    {circuit.fastestLapDriverId && (
                      <span style={{ fontSize: '0.8rem', color: '#aaa', fontWeight: 400 }}>
                        ({formatId(circuit.fastestLapDriverId)})
                      </span>
                    )}
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Year Set</span>
                  <span className="detail-value">{circuit.fastestLapYear ?? '—'}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Team</span>
                  <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="team-color-dot" style={{ background: teamColor(circuit.fastestLapTeamId) }} />
                    {formatId(circuit.fastestLapTeamId)}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Stats bar */}
          <section className="section">
            <div className="section-title">At a Glance</div>
            <div className="track-stats-row">
              <div className="track-stat">
                <div className="track-stat-value">{circuit.firstParticipationYear}</div>
                <div className="track-stat-label">First race</div>
              </div>
              <div className="track-stat">
                <div className="track-stat-value">{new Date().getFullYear() - circuit.firstParticipationYear + 1}</div>
                <div className="track-stat-label">Years on calendar</div>
              </div>
              <div className="track-stat">
                <div className="track-stat-value">{circuit.numberOfCorners}</div>
                <div className="track-stat-label">Corners</div>
              </div>
              <div className="track-stat">
                <div className="track-stat-value">{(circuit.circuitLength / 1000).toFixed(3)}<span style={{ fontSize: '0.8rem' }}> km</span></div>
                <div className="track-stat-label">Track length</div>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  )
}

// ─── Schedule Page ───────────────────────────────────────────────────────────

const SESSION_ORDER = [
  { key: 'fp1',        label: 'FP1',               badge: 'badge-fp' },
  { key: 'fp2',        label: 'FP2',               badge: 'badge-fp' },
  { key: 'fp3',        label: 'FP3',               badge: 'badge-fp' },
  { key: 'sprintQualy',label: 'Sprint Qualifying',  badge: 'badge-sprint' },
  { key: 'sprintRace', label: 'Sprint Race',        badge: 'badge-sprint' },
  { key: 'qualy',      label: 'Qualifying',         badge: 'badge-qualy' },
  { key: 'race',       label: 'Race',               badge: 'badge-race' },
]

function formatSessionDateTime(date, time) {
  if (!date) return null
  const dt = new Date(`${date}T${time ?? '00:00:00Z'}`)
  const datePart = dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
  const utcPart = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })
  const londonPart = dt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })
  // Determine whether London is on BST (+1) or GMT (+0) at this moment
  const londonOffset = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', timeZoneName: 'short' })
    .formatToParts(dt).find(p => p.type === 'timeZoneName')?.value ?? 'GMT'
  return { datePart, utcPart, londonPart, londonLabel: londonOffset }
}

function SchedulePage() {
  const [races, setRaces] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchJSON(`${BASE}/current`)
      .then(d => setRaces(d.races ?? []))
      .catch(err => setError(err.message))
  }, [])

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Find the next upcoming race index
  const nextIdx = races
    ? races.findIndex(r => new Date(r.schedule.race.date) >= today)
    : -1

  return (
    <>
      {error && <div className="error-msg">Failed to load schedule: {error}</div>}

      {!races && !error && (
        <div className="detail-skeleton">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="skeleton-bar" style={{ width: '100%', height: 80, marginBottom: 12, borderRadius: 8 }} />
          ))}
        </div>
      )}

      {races && (
        <div className="schedule-list">
          {races.map((race, idx) => {
            const raceDate = new Date(race.schedule.race.date)
            const isPast = raceDate < today
            const isNext = idx === nextIdx
            const sessions = SESSION_ORDER
              .map(s => ({ ...s, ...race.schedule[s.key] }))
              .filter(s => s.date)

            return (
              <div
                key={race.raceId}
                className={`schedule-card ${isPast && !race.winner?.driverId ? 'past' : ''} ${isNext ? 'next' : ''}`}
              >
                {isNext && <div className="next-badge">Next Race</div>}
                <div className="schedule-card-header">
                  <div className="schedule-round">R{race.round}</div>
                  <div className="schedule-title-block">
                    <div className="schedule-race-name">{race.raceName}</div>
                    <div className="schedule-location">
                      {flag(race.circuit?.country)} {race.circuit?.city}, {race.circuit?.country} — {race.circuit?.circuitName}
                    </div>
                  </div>
                  {race.winner?.driverId && (
                    <div className="schedule-winner">
                      <div className="schedule-winner-label">Winner</div>
                      <div className="schedule-winner-name">{race.winner.name} {race.winner.surname}</div>
                    </div>
                  )}
                </div>

                <div className="schedule-sessions">
                  {sessions.map(s => {
                    const dt = formatSessionDateTime(s.date, s.time)
                    return (
                      <div key={s.key} className="schedule-session">
                        <span className={`session-badge ${s.badge}`}>{s.label}</span>
                        <span className="schedule-session-date">{dt?.datePart}</span>
                        <span className="schedule-session-time">{dt?.utcPart} UTC</span>
                        <span className="schedule-session-time">{dt?.londonPart} {dt?.londonLabel}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

// ─── App Shell ────────────────────────────────────────────────────────────────

export default function App() {
  const [page, setPage] = useState('standings')
  const [year, setYear] = useState(CURRENT_YEAR)
  const years = buildYears()

  return (
    <>
      <header className="header">
        <div className="header-left">
          <img src={f1Logo} alt="Formula 1" className="f1-logo" />
        </div>
        {page !== 'tracks' && page !== 'schedule' && (
          <select
            className="year-select"
            value={year}
            onChange={e => setYear(Number(e.target.value))}
          >
            {years.map(y => (
              <option key={y} value={y}>{y} Season</option>
            ))}
          </select>
        )}
      </header>

      <nav className="tab-nav">
        <button className={`tab-btn ${page === 'standings' ? 'active' : ''}`} onClick={() => setPage('standings')}>
          Standings
        </button>
        <button className={`tab-btn ${page === 'race' ? 'active' : ''}`} onClick={() => setPage('race')}>
          Race Details
        </button>
        <button className={`tab-btn ${page === 'tracks' ? 'active' : ''}`} onClick={() => setPage('tracks')}>
          Tracks
        </button>
        <button className={`tab-btn ${page === 'schedule' ? 'active' : ''}`} onClick={() => setPage('schedule')}>
          {CURRENT_YEAR} Calendar
        </button>
      </nav>

      {page === 'standings' && <StandingsPage year={year} setYear={setYear} />}
      {page === 'race'      && <RaceDetailsPage year={year} />}
      {page === 'tracks'    && <TracksPage />}
      {page === 'schedule'  && <SchedulePage />}
    </>
  )
}
