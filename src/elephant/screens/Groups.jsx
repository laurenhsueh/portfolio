// Groups: one big task done together, like a group project. Each step shows who's on it: tap
// "I'll take it" to claim an open step, check off your own, and everyone's finished steps fill in
// the group's progress. Friends are simulated (see groups.js).
import { useEffect, useRef, useState } from 'react'
import { AnimalArt, Icon, Svg } from '../art/Art'
import { inviteLink, joined, joinedGroup, progress } from '../groups'
import { COLORS, formatDue } from '../model'
import { Avatar, BackHeader, Button, Check, NavBar, Sheet, useApp } from '../ui'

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

const stepsLabel = (g) => {
  const p = progress(g)
  return `${p.done} of ${p.total} steps done`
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
          <div className="el-groupsintro" aria-hidden>
            {['You', 'Timmy', 'Rachel'].map((n, i) => (
              <div key={n} className="el-groupsintro-row">
                <Avatar color={['#b48954', '#6c7b58', '#852727'][i]} size={28} />
                <span className="el-groupsintro-bar" style={{ width: `${[70, 52, 38][i]}%` }} />
              </div>
            ))}
          </div>
          <h2 className="el-h2 el-mt8">Do a big task together.</h2>
          <p className="el-body2 el-secondary">Share one task with friends. Everyone takes a step.</p>
          <div className="el-stack16 el-mt24">
            <Button onClick={() => nav.push('newGroup')}>Start a group task</Button>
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
              aria-label="New group task"
              onClick={() => nav.push('newGroup')}
            >
              <Svg art={Icon.plus} className="el-icon20" />
            </button>
          </div>
          <ul className="el-grouplist">
            {state.groups.map((g) => {
              const p = progress(g)
              const people = joined(g, now).length + 1
              return (
                <li key={g.id}>
                  <button type="button" className="el-grouprow" onClick={() => nav.push('group', { id: g.id })}>
                    <span className="el-grouprow-art" style={{ background: COLORS[g.color].surface }}>
                      <AnimalArt
                        style={g.style}
                        color={g.color}
                        size="mini"
                        progress={p.total ? p.done / p.total : 0}
                      />
                    </span>
                    <span className="el-grow el-minw0">
                      <span className="el-body2 el-strong el-ellipsis el-block">{g.name}</span>
                      <span className="el-caption el-secondary">
                        {stepsLabel(g)} · {people} {people === 1 ? 'person' : 'people'}
                      </span>
                    </span>
                    <Svg art={Icon.chevron} className="el-icon20 el-subtle" />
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

export function Group({ params }) {
  const { state, dispatch, toast } = useApp()
  const now = useNow()
  const g = state.groups.find((x) => x.id === params.id)
  const [settings, setSettings] = useState(false)
  const [adding, setAdding] = useState(false)
  const [text, setText] = useState('')
  const textRef = useRef('')
  if (!g) return null

  const p = progress(g)
  const pct = p.total ? Math.round((p.done / p.total) * 100) : 0
  const people = [
    { id: 'you', name: 'You', color: state.user?.color },
    ...joined(g, now).map((m) => ({ id: m.id, name: m.name, color: m.color })),
  ]
  const who = (id) => people.find((x) => x.id === id) || g.members.find((m) => m.id === id)
  const alone = people.length === 1
  const showHint = !state.tips.groups
  const hint =
    p.total && p.done === p.total
      ? 'Every step is done. Nice work, team.'
      : `${p.total - p.done} left${p.open ? ` · ${p.open} nobody has taken yet` : ''}`

  const invite = async () => {
    const ok = await share(`Help me with ${g.name} on Elephant`, inviteLink(g), toast)
    if (ok) dispatch({ type: 'invite', id: g.id })
  }
  const commit = () => {
    const t = textRef.current.trim()
    textRef.current = ''
    if (t) dispatch({ type: 'addGroupStep', id: g.id, text: t })
    setText('')
    setAdding(false)
  }

  return (
    <div className="el-screen el-pad el-withnav">
      <div className="el-stack16">
        <BackHeader title={g.name} />

        {/* the shared progress: label, big number, bar, who's in */}
        <button type="button" className="el-progress" onClick={() => setSettings(true)} aria-label="Group settings">
          <span className="el-progress-head">
            <Svg art={Icon.groups} className="el-icon24 el-progress-icon" />
            <span className="el-body el-strong el-grow">Group progress</span>
            <Svg art={Icon.more} className="el-icon24 el-progress-more" />
          </span>
          <span className="el-progress-nums">
            <span className="el-progress-big">{p.done}</span>
            <span className="el-progress-of">/ {p.total} steps</span>
            <span className="el-progress-pct">{pct}%</span>
          </span>
          <span className="el-goalbar">
            <span style={{ width: `${pct}%`, background: COLORS[g.color].accent }} />
          </span>
          <span className="el-progress-foot">
            <span className="el-body2 el-secondary el-grow">
              {hint}
              {g.due ? ` · due ${formatDue(g.due)}` : ''}
            </span>
            <span className="el-avatars" aria-label={`${people.length} in this group`}>
              {people.slice(0, 5).map((m) => (
                <Avatar key={m.id} color={m.color} size={24} name={m.name} />
              ))}
            </span>
          </span>
        </button>

        {showHint && (
          <div className="el-coach is-top" role="note">
            <span className="el-body2">Tap “I’ll take it” to claim a step. Everyone’s done steps fill the bar.</span>
            <button
              type="button"
              className="el-coach-x"
              aria-label="Dismiss tip"
              onClick={() => dispatch({ type: 'tipSeen', tip: 'groups' })}
            >
              <Svg art={Icon.close} className="el-icon12" />
            </button>
          </div>
        )}

        {alone && (
          <div className="el-invitecard">
            <p className="el-body2">
              {g.invited
                ? 'Invite sent. Friends will show up here.'
                : 'It’s just you. Invite friends to split the steps.'}
            </p>
            <Button kind="secondary" onClick={invite}>
              Share invite link
            </Button>
          </div>
        )}

        <h2 className="el-h3 el-mt8">Steps</h2>
        <div className="el-stack8">
          {g.steps.map((s) => {
            const owner = s.owner && s.owner !== 'you' ? who(s.owner) : null
            const yours = s.owner === 'you'
            return (
              <div key={s.id} className={`el-gstep ${s.done ? 'is-done' : ''} ${yours ? 'is-yours' : ''}`}>
                {yours || (s.done && !owner) ? (
                  <button
                    type="button"
                    className="el-gstep-check"
                    aria-label={s.done ? `${s.text}, done. Tap to undo.` : `Mark ${s.text} done`}
                    onClick={() => dispatch({ type: 'toggleGroupStep', id: g.id, stepId: s.id })}
                  >
                    <Check done={s.done} />
                  </button>
                ) : (
                  <span className="el-gstep-check" aria-hidden>
                    <Check done={s.done} />
                  </span>
                )}
                <span className="el-body2 el-grow el-minw0">{s.text}</span>
                {!s.owner && !s.done && (
                  <button
                    type="button"
                    className="el-pillbtn el-pillbtn--sm"
                    onClick={() => {
                      dispatch({ type: 'claimStep', id: g.id, stepId: s.id })
                      if (showHint) dispatch({ type: 'tipSeen', tip: 'groups' })
                    }}
                  >
                    I’ll take it
                  </button>
                )}
                {yours && !s.done && (
                  <button
                    type="button"
                    className="el-owner is-you"
                    aria-label={`You're on ${s.text}. Tap to let it go.`}
                    onClick={() => dispatch({ type: 'claimStep', id: g.id, stepId: s.id, release: true })}
                  >
                    <Avatar color={state.user?.color} size={22} name={state.user?.name} />
                    You
                  </button>
                )}
                {owner && (
                  <span className="el-owner">
                    <Avatar color={owner.color} size={22} name={owner.name} />
                    {owner.name}
                  </span>
                )}
              </div>
            )
          })}
          {adding ? (
            <form
              className="el-addbite"
              onSubmit={(e) => {
                e.preventDefault()
                commit()
              }}
            >
              <Svg art={Icon.plus} className="el-icon24 el-subtle" />
              <input
                className="el-addbite-input"
                placeholder="New step"
                aria-label="New step"
                value={text}
                autoFocus
                onChange={(e) => {
                  textRef.current = e.target.value
                  setText(e.target.value)
                }}
                onBlur={commit}
              />
            </form>
          ) : (
            <button type="button" className="el-addbite" onClick={() => setAdding(true)}>
              <Svg art={Icon.plus} className="el-icon24 el-subtle" />
              <span className="el-body2 el-secondary">Add a step</span>
            </button>
          )}
        </div>
      </div>

      <NavBar active="groups" />

      <GroupSettings g={g} open={settings} onClose={() => setSettings(false)} onInvite={invite} />
    </div>
  )
}

/** The group's name, sharing, and leaving */
function GroupSettings({ g, open, onClose, onInvite }) {
  const { dispatch, nav, toast, snapshot } = useApp()
  const [name, setName] = useState(g.name)
  useEffect(() => {
    if (open) setName(g.name)
  }, [open, g.name])
  return (
    <Sheet open={open} onClose={onClose} label="Group settings">
      <div className="el-stack16 el-w100">
        <h2 className="el-h1">Group settings</h2>
        <div className="el-stack8">
          <label className="el-body2 el-secondary" htmlFor="el-gname">
            Name
          </label>
          <input
            id="el-gname"
            className="el-input"
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button
          disabled={!name.trim() || name.trim() === g.name}
          onClick={() => {
            const snap = snapshot()
            dispatch({ type: 'updateGroup', id: g.id, patch: { name: name.trim() } })
            toast('Group updated', snap)
            onClose()
          }}
        >
          Save
        </Button>
        <Button kind="secondary" onClick={onInvite}>
          Share invite link
        </Button>
        <Button
          kind="danger"
          onClick={() => {
            const snap = snapshot()
            onClose()
            dispatch({ type: 'leaveGroup', id: g.id })
            nav.pop()
            toast(`Left ${g.name}`, snap)
          }}
        >
          Leave group
        </Button>
      </div>
    </Sheet>
  )
}
