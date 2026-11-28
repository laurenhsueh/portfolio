// Study groups: a weekly bite goal shared with friends, a podium, nudges and a weekly recap.
// Friends are simulated (see groups.js); your own count is the bites you eat on your plate.
import { useEffect, useState } from 'react'
import { AnimalArt, Icon, Svg } from '../art/Art'
import { board, inviteLink, joinedGroup, newGroup, recapLine, weekInfo, weekLabel } from '../groups'
import { COLORS } from '../model'
import { Avatar, BackHeader, Button, Footer, NavBar, Sheet, useApp } from '../ui'
import { ColorPicker, StylePicker } from './Create'

export function useNow(ms = 3000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

async function share(text, url, toast) {
  const full = `https://${url}`
  try {
    if (navigator.share) {
      await navigator.share({ text, url: full })
      return true
    }
  } catch (e) {
    if (e?.name === 'AbortError') return false
  }
  try {
    await navigator.clipboard.writeText(`${text} ${full}`)
    toast('Invite link copied')
  } catch {
    toast(full)
  }
  return true
}

export default function Groups() {
  const { state, dispatch, nav } = useApp()
  const now = useNow()
  const [joining, setJoining] = useState(false)
  const [code, setCode] = useState('')

  const join = (e) => {
    e.preventDefault()
    if (!code.trim()) return
    const g = joinedGroup(code.trim())
    dispatch({ type: 'addGroup', group: g })
    setJoining(false)
    setCode('')
    nav.push('group', { id: g.id })
  }

  return (
    <div className="el-screen el-pad el-withnav">
      {state.groups.length === 0 ? (
        <div className="el-stack16">
          <h1 className="el-h1">Groups</h1>
          <div className="el-podium-empty" aria-hidden>
            <div className="el-ph">
              <i className="el-ph-dot" />
              <i className="el-ph-block" style={{ height: 48 }} />
            </div>
            <div className="el-ph">
              <i className="el-ph-dot" />
              <i className="el-ph-block" style={{ height: 68 }} />
            </div>
            <div className="el-ph">
              <i className="el-ph-dot" />
              <i className="el-ph-block" style={{ height: 34 }} />
            </div>
          </div>
          <h2 className="el-h2 el-mt8">Make it a friendly race.</h2>
          <p className="el-body2 el-secondary">
            Set a weekly bite goal with friends. Climb the board and hit the goal together.
          </p>
          <div className="el-stack16 el-mt24">
            <Button onClick={() => nav.push('newGroup')}>Create a group</Button>
            <Button kind="secondary" onClick={() => setJoining(true)}>
              Join with a link
            </Button>
          </div>
        </div>
      ) : (
        <div className="el-stack16">
          <div className="el-header">
            <h1 className="el-h1 el-grow">Groups</h1>
            <button
              type="button"
              className="el-iconbtn el-iconbtn--outline"
              aria-label="New group"
              onClick={() => nav.push('newGroup')}
            >
              <Svg art={Icon.plus} className="el-icon20" />
            </button>
          </div>
          <ul className="el-grouplist">
            {state.groups.map((g) => {
              const w = weekInfo(g, state.eaten, now)
              return (
                <li key={g.id}>
                  <button type="button" className="el-grouprow" onClick={() => nav.push('group', { id: g.id })}>
                    <span className="el-grouprow-art" style={{ background: COLORS[g.color].surface }}>
                      <AnimalArt style={g.style} color={g.color} size="mini" />
                    </span>
                    <span className="el-grow el-minw0">
                      <span className="el-body2 el-strong el-ellipsis el-block">{g.name}</span>
                      <span className="el-caption el-secondary">
                        {w.over ? 'Week’s done' : `${w.daysLeft} days left`}
                      </span>
                    </span>
                    <span className="el-countpill" style={{ background: COLORS[g.color].surface }}>
                      {w.total} of {g.goal} bites
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <button type="button" className="el-textbtn el-mt8" onClick={() => setJoining(true)}>
            Join with a link
          </button>
        </div>
      )}

      <NavBar active="groups" />

      <Sheet open={joining} onClose={() => setJoining(false)} label="Join a group">
        <form className="el-stack16 el-w100" onSubmit={join}>
          <h2 className="el-h1">Join a group</h2>
          <p className="el-body2 el-secondary">Paste the invite link a friend sent you.</p>
          <input
            className="el-input"
            placeholder="laurenhsueh.com/elephant/g/…"
            aria-label="Invite link"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
          />
          <Button type="submit" disabled={!code.trim()}>
            Join
          </Button>
        </form>
      </Sheet>
    </div>
  )
}

export function NewGroup() {
  const { dispatch, nav, toast } = useApp()
  const [g, setG] = useState({ name: '', amount: 40, per: 'week', color: 'tan', style: 'elephant' })
  const [shared, setShared] = useState(false)
  const set = (patch) => setG((x) => ({ ...x, ...patch }))
  const link = inviteLink({ name: g.name || 'my group' })
  const step = g.per === 'day' ? 1 : 5
  const max = g.per === 'day' ? 30 : 200
  const create = () => {
    // the board counts a week at a time, so a daily goal becomes 7 days' worth
    const group = newGroup({ ...g, name: g.name.trim(), goal: g.per === 'day' ? g.amount * 7 : g.amount })
    dispatch({ type: 'addGroup', group })
    if (shared) dispatch({ type: 'invite', id: group.id })
    nav.replace('group', { id: group.id })
  }
  return (
    <div className="el-screen el-pad el-between">
      <div className="el-stack16">
        <BackHeader title="New group" />
        <input
          className="el-input"
          placeholder="Group name"
          aria-label="Group name"
          value={g.name}
          maxLength={30}
          onChange={(e) => set({ name: e.target.value })}
          autoFocus
        />
        <div className="el-goalcard" style={{ background: COLORS[g.color].surface }}>
          <AnimalArt style={g.style} color={g.color} size="mini" className="el-goalcard-art" />
          <div className="el-goalcard-controls">
            <div className="el-stepper" role="group" aria-label="Bite goal">
              <button
                type="button"
                aria-label="Fewer bites"
                onClick={() => set({ amount: Math.max(1, g.amount - step) })}
              >
                −
              </button>
              <span className="el-h2" aria-live="polite">
                {g.amount}
              </span>
              <button
                type="button"
                aria-label="More bites"
                onClick={() => set({ amount: Math.min(max, g.amount + step) })}
              >
                +
              </button>
            </div>
            <label className="el-selectpill">
              <span className="el-sr">Goal period</span>
              <select
                value={g.per}
                onChange={(e) => {
                  const per = e.target.value
                  // keep the same pace when switching: 40 a week ≈ 6 a day
                  const amount = per === 'day' ? Math.max(1, Math.round(g.amount / 7)) : g.amount * 7
                  set({ per, amount: Math.min(per === 'day' ? 30 : 200, amount) })
                }}
              >
                <option value="week">bites a week</option>
                <option value="day">bites a day</option>
              </select>
            </label>
          </div>
        </div>
        <div className="el-stack8">
          <p className="el-body2 el-secondary" id="el-gcolor">
            Color
          </p>
          <ColorPicker value={g.color} onChange={(color) => set({ color })} labelledBy="el-gcolor" />
        </div>
        <div className="el-stack8">
          <p className="el-body2 el-secondary" id="el-gstyle">
            Style
          </p>
          <StylePicker value={g.style} onChange={(style) => set({ style })} labelledBy="el-gstyle" />
        </div>
        <div className="el-linkfield">
          <span className="el-body2 el-secondary el-ellipsis el-grow">{link}</span>
          <button
            type="button"
            className="el-smallpill el-smallpill--muted"
            disabled={!g.name.trim()}
            onClick={async () => setShared((await share(`Join ${g.name} on Elephant`, link, toast)) || shared)}
          >
            {shared ? 'Shared' : 'Share'}
          </button>
        </div>
      </div>
      <Footer>
        <Button onClick={create} disabled={!g.name.trim()}>
          Create group
        </Button>
      </Footer>
    </div>
  )
}

const PODIUM_H = [120, 84, 60] // 1st, 2nd, 3rd
const PODIUM_H_BIG = [210, 160, 120] // three or fewer people: the board fills the screen

export function Group({ params }) {
  const { state, dispatch, toast } = useApp()
  const now = useNow()
  const g = state.groups.find((x) => x.id === params.id)
  const [nudging, setNudging] = useState(null)
  const [msg, setMsg] = useState('')
  const [settings, setSettings] = useState(false)
  if (!g) return null
  const w = weekInfo(g, state.eaten, now)
  const rows = w.rows
  const alone = rows.length === 1
  const big = rows.length <= 3
  const top = rows.slice(0, 3)
  const order = top.length === 3 ? [top[1], top[0], top[2]] : top.length === 2 ? [top[1], top[0]] : top
  const rest = rows.slice(3)
  const avg = w.total / rows.length
  const canNudge = (r) => !r.you && r.bites < Math.max(2, avg * 0.6)
  const nudgeRow = rows.find((r) => r.id === nudging)
  const pct = Math.min(100, Math.round((w.total / g.goal) * 100))
  const toGo = Math.max(0, g.goal - w.total)
  const hint = w.hit
    ? 'Goal reached. Tap to see your week.'
    : w.over
      ? 'This week is over. Tap to see your week.'
      : `You can still hit the goal. ${toGo} bite${toGo === 1 ? '' : 's'} to go, ${w.daysLeft} day${w.daysLeft === 1 ? '' : 's'} left.`

  const invite = async () => {
    const ok = await share(`Join ${g.name} on Elephant`, inviteLink(g), toast)
    if (ok) dispatch({ type: 'invite', id: g.id })
  }

  return (
    <div className="el-screen el-pad el-withnav">
      <div className="el-stack16">
        <BackHeader title={g.name} />
        {/* the shared goal, laid out like a stats card: label, big number, bar, one line of
            context. Tap it (or ⋯) for the goal and group settings. */}
        <button
          type="button"
          className="el-progress"
          onClick={() => setSettings(true)}
          aria-label={`Group goal: ${w.total} of ${g.goal} bites this week. ${hint}. Open group settings.`}
        >
          <span className="el-progress-head">
            <Svg art={Icon.groups} className="el-icon24 el-progress-icon" />
            <span className="el-body el-strong el-grow">Group goal</span>
            <Svg art={Icon.more} className="el-icon24 el-progress-more" />
          </span>
          <span className="el-progress-nums">
            <span className="el-progress-big">{w.total}</span>
            <span className="el-progress-of">/ {g.goal} bites</span>
            <span className="el-progress-pct">{pct}%</span>
          </span>
          <span className="el-goalbar">
            <span style={{ width: `${pct}%`, background: COLORS[g.color].accent }} />
          </span>
          <span className="el-body2 el-secondary">{hint}</span>
        </button>

        <h2 className="el-h3 el-mt8">This week’s leaders</h2>

        <div className={`el-podium ${big ? 'el-podium--big' : ''}`}>
          {alone && <PodiumGhost big={big} />}
          {order.map((r) => {
            const rank = rows.indexOf(r)
            return (
              <div key={r.id} className="el-podium-col">
                <Avatar color={r.color} size={big ? 60 : 44} />
                <span className={big ? 'el-body' : 'el-body2'}>{r.name}</span>
                <div
                  className="el-podium-block"
                  style={{
                    height: alone ? (big ? 130 : 68) : (big ? PODIUM_H_BIG : PODIUM_H)[rank],
                    background: COLORS[g.color].accent,
                  }}
                >
                  <span className={big ? 'el-h1' : 'el-h2'}>{r.bites}</span>
                  <span className="el-caption">bites</span>
                </div>
              </div>
            )
          })}
          {alone && <PodiumGhost big={big} />}
        </div>

        {alone ? (
          <div className="el-stack16">
            <p className="el-caption el-secondary">It’s just you so far. Your bites still count.</p>
            <Button kind="secondary" onClick={invite}>
              Share invite link
            </Button>
          </div>
        ) : (
          <div className="el-stack4">
            {rest.map((r, i) => (
              <div key={r.id} className="el-rankrow">
                <span className="el-body2 el-secondary el-rank">{i + 4}</span>
                <Avatar color={r.color} size={32} />
                <span className="el-body el-strong el-grow">{r.name}</span>
                {canNudge(r) && (
                  <button type="button" className="el-pillbtn" onClick={() => setNudging(r.id)}>
                    Nudge
                  </button>
                )}
                <span className="el-h3">{r.bites}</span>
              </div>
            ))}
            {rest.length === 0 &&
              rows
                .filter(canNudge)
                .slice(0, 1)
                .map((r) => (
                  <button type="button" key={r.id} className="el-textbtn" onClick={() => setNudging(r.id)}>
                    Nudge {r.name}
                  </button>
                ))}
          </div>
        )}
      </div>

      <NavBar active="groups" />

      <Sheet open={Boolean(nudgeRow)} onClose={() => setNudging(null)} label="Send a nudge">
        {nudgeRow && (
          <div className="el-stack16 el-w100">
            <div className="el-who">
              <Avatar color={nudgeRow.color} size={48} />
              <div>
                <p className="el-h2">{nudgeRow.name}</p>
                <p className="el-body2 el-secondary">
                  {nudgeRow.bites} bite{nudgeRow.bites === 1 ? '' : 's'} this week
                </p>
              </div>
            </div>
            <div className="el-chips">
              {['one bite today?', 'study together tonight?', 'you’ve got this'].map((m) => (
                <button
                  type="button"
                  key={m}
                  className={`el-pillbtn ${msg === m ? 'is-on' : ''}`}
                  onClick={() => setMsg(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <input
              className="el-input el-input--box"
              placeholder="Write your own…"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
            <Button
              disabled={!msg.trim()}
              onClick={() => {
                dispatch({ type: 'nudge', id: g.id, memberId: nudgeRow.id, text: msg.trim() })
                toast(`Nudge sent to ${nudgeRow.name}`)
                setMsg('')
                setNudging(null)
              }}
            >
              Send nudge
            </Button>
          </div>
        )}
      </Sheet>

      <GroupSettings
        g={g}
        open={settings}
        onClose={() => setSettings(false)}
        onInvite={invite}
        weekDone={w.over || w.hit}
      />
    </div>
  )
}

function PodiumGhost({ big }) {
  return (
    <div className="el-podium-col is-ghost" aria-hidden>
      <i className="el-ph-dot" />
      <span className={big ? 'el-body' : 'el-body2'}>&nbsp;</span>
      <i className="el-ph-block" style={{ height: big ? 90 : 48 }} />
    </div>
  )
}

export function Recap({ params }) {
  const { state, dispatch, nav, toast } = useApp()
  const g = state.groups.find((x) => x.id === params.id)
  const [next, setNext] = useState(() =>
    g ? Math.max(g.goal, Math.ceil(weekInfo(g, state.eaten).total / 5) * 5) + 5 : 40,
  )
  const [editing, setEditing] = useState(false)
  if (!g) return null
  const w = weekInfo(g, state.eaten)
  const rows = board(g, state.eaten)
  const line = recapLine(g, state.eaten, state.user?.name)
  return (
    <div className="el-screen el-pad el-between">
      <div className="el-stack16">
        <BackHeader />
        <div className="el-recap" style={{ background: COLORS[g.color].surface }}>
          <div className="el-recap-head">
            <div>
              <h1 className="el-h2">{g.name}</h1>
              <p className="el-caption el-secondary">
                {w.total}/{g.goal} bites completed
              </p>
            </div>
            <span className="el-whitepill el-caption">{weekLabel(g)}</span>
          </div>
          <div className="el-recap-circle">
            <div className="el-recap-avatars">
              {rows.slice(0, 5).map((r, i, arr) => {
                const a = Math.PI * (0.15 + (0.7 * i) / Math.max(1, arr.length - 1))
                return (
                  <span
                    key={r.id}
                    style={{ left: `${50 - Math.cos(a) * 40}%`, top: `${36 - Math.sin(a) * 26}%` }}
                    title={r.you ? state.user?.name : r.name}
                  >
                    <Avatar color={r.color} size={26} />
                  </span>
                )
              })}
            </div>
            <AnimalArt style={g.style} color={g.color} className="el-recap-art" />
          </div>
          <p className="el-body el-center">{line}</p>
        </div>
        <div className="el-nextweek">
          {editing ? (
            <div className="el-stepper el-stepper--outline" role="group" aria-label="Next week's goal">
              <button type="button" aria-label="Fewer bites" onClick={() => setNext((n) => Math.max(5, n - 5))}>
                −
              </button>
              <span className="el-h2">{next}</span>
              <button type="button" aria-label="More bites" onClick={() => setNext((n) => Math.min(200, n + 5))}>
                +
              </button>
            </div>
          ) : (
            <span className="el-h2 el-grow">{next} bites next week</span>
          )}
          <button type="button" className="el-pillbtn" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Done' : 'Change'}
          </button>
        </div>
      </div>
      <Footer>
        <Button kind="secondary" onClick={() => share(`${g.name}: ${line}`, inviteLink(g), toast)}>
          Share
        </Button>
        <Button
          onClick={() => {
            dispatch({ type: 'nextWeek', id: g.id, goal: next })
            nav.pop()
            toast('New week started')
          }}
        >
          Start next week
        </Button>
      </Footer>
    </div>
  )
}

/** Goal (how many bites, a week or a day), the group's name, sharing, the weekly recap, leaving */
function GroupSettings({ g, open, onClose, onInvite, weekDone }) {
  const { dispatch, nav, toast } = useApp()
  const per = g.per || 'week'
  const [amount, setAmount] = useState(per === 'day' ? Math.round(g.goal / 7) : g.goal)
  const [unit, setUnit] = useState(per)
  const [name, setName] = useState(g.name)
  useEffect(() => {
    if (!open) return
    const p = g.per || 'week'
    setUnit(p)
    setAmount(p === 'day' ? Math.round(g.goal / 7) : g.goal)
    setName(g.name)
  }, [open, g])
  const step = unit === 'day' ? 1 : 5
  const max = unit === 'day' ? 30 : 200
  const goal = unit === 'day' ? amount * 7 : amount
  const changed = goal !== g.goal || unit !== per || (name.trim() && name.trim() !== g.name)
  return (
    <Sheet open={open} onClose={onClose} label="Group settings">
      <div className="el-stack16 el-w100">
        <h2 className="el-h1">Group settings</h2>
        <div className="el-stack8">
          <p className="el-body2 el-secondary">Goal</p>
          <div className="el-goalrow">
            <div className="el-stepper el-stepper--outline" role="group" aria-label="Bite goal">
              <button type="button" aria-label="Fewer bites" onClick={() => setAmount((n) => Math.max(1, n - step))}>
                −
              </button>
              <span className="el-h2" aria-live="polite">
                {amount}
              </span>
              <button type="button" aria-label="More bites" onClick={() => setAmount((n) => Math.min(max, n + step))}>
                +
              </button>
            </div>
            <label className="el-selectpill el-selectpill--outline">
              <span className="el-sr">Goal period</span>
              <select
                value={unit}
                onChange={(e) => {
                  const u = e.target.value
                  setAmount((n) =>
                    Math.min(u === 'day' ? 30 : 200, Math.max(1, u === 'day' ? Math.round(n / 7) : n * 7)),
                  )
                  setUnit(u)
                }}
              >
                <option value="week">bites a week</option>
                <option value="day">bites a day</option>
              </select>
            </label>
          </div>
        </div>
        <div className="el-stack8">
          <label className="el-body2 el-secondary" htmlFor="el-gname">
            Name
          </label>
          <input
            id="el-gname"
            className="el-input"
            value={name}
            maxLength={30}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button
          disabled={!changed}
          onClick={() => {
            dispatch({ type: 'updateGroup', id: g.id, patch: { goal, per: unit, name: name.trim() || g.name } })
            toast('Group updated')
            onClose()
          }}
        >
          Save
        </Button>
        {weekDone && (
          <Button
            kind="secondary"
            onClick={() => {
              onClose()
              nav.push('recap', { id: g.id })
            }}
          >
            See your week
          </Button>
        )}
        <Button kind="secondary" onClick={onInvite}>
          Share invite link
        </Button>
        <Button
          kind="danger"
          onClick={() => {
            onClose()
            dispatch({ type: 'leaveGroup', id: g.id })
            nav.pop()
            toast(`Left ${g.name}`)
          }}
        >
          Leave group
        </Button>
      </div>
    </Sheet>
  )
}
