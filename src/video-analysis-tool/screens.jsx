// Brand → breakdown → scripts, plus saved. Home (links and work in progress) is in home.jsx.
import { useEffect, useRef, useState } from 'react'
import { STAGES } from './api'
import { PartMedia } from './player'
import { AGES, COMMUNITIES, ELEMENT_LABELS, GOALS, INDUSTRIES, SKILLS, TEAM_SIZES, TOOLS } from './data'
import {
  Button,
  Chips,
  compact,
  Field,
  Header,
  Icon,
  mmss,
  Select,
  StarButton,
  TextArea,
  TextInput,
  useElapsed,
} from './ui'

const img = (b64) => (b64 ? `data:image/jpeg;base64,${b64}` : '')

/* ---------- 2. Brand ---------- */

export function BrandScreen({
  brand,
  setBrand,
  onSubmit,
  title = 'Tell us about your brand',
  intro = 'Motif uses this to fit the reference to your audience and goals.',
  submitLabel = 'Save brand',
  submitIcon = 'check',
  aside,
}) {
  const [errors, setErrors] = useState({})
  const [more, setMore] = useState(
    () => !!(brand.demographics?.ages?.length || brand.team?.size || brand.team?.tools?.length),
  )
  const set = (k, v) => {
    setBrand((b) => ({ ...b, [k]: v }))
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }))
  }
  const setIn = (group, k, v) =>
    setBrand((b) => {
      const g = b[group] || {}
      return { ...b, [group]: { ...g, [k]: typeof v === 'function' ? v(g[k]) : v } }
    })

  function submit(e) {
    e.preventDefault()
    const next = {}
    if (!brand.name?.trim()) next.name = 'Add your brand’s name.'
    if (!brand.industryPick) next.industryPick = 'Pick an industry.'
    if (brand.industryPick === 'Other' && !brand.industryOther?.trim()) next.industryOther = 'Describe your industry.'
    if (!brand.goalPick) next.goalPick = 'Pick a goal.'
    if (brand.goalPick === 'Other' && !brand.goalOther?.trim()) next.goalOther = 'Describe your goal.'
    setErrors(next)
    if (Object.keys(next).length) {
      document
        .querySelector(`[data-field="${Object.keys(next)[0]}"] input, [data-field="${Object.keys(next)[0]}"] select`)
        ?.focus()
      return
    }
    onSubmit()
  }

  return (
    <form onSubmit={submit} noValidate>
      <Header title={title}>{intro}</Header>
      {aside}

      <section className="m-card m-reveal" style={{ '--i': 0 }} aria-label="Your brand">
        <div className="m-form">
          <div data-field="name">
            <Field label="Brand name" error={errors.name}>
              {(a) => (
                <TextInput
                  {...a}
                  value={brand.name || ''}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g. Eastside Food Bank"
                  maxLength={120}
                  autoComplete="organization"
                />
              )}
            </Field>
          </div>
          <div data-field="industryPick">
            <Field label="Industry" error={errors.industryPick}>
              {(a) => (
                <Select
                  {...a}
                  options={[...INDUSTRIES, 'Other']}
                  placeholder="Select an industry"
                  value={brand.industryPick || ''}
                  onChange={(e) => set('industryPick', e.target.value)}
                />
              )}
            </Field>
          </div>
          {brand.industryPick === 'Other' && (
            <div data-field="industryOther" className="m-reveal-quick">
              <Field label="Your industry" error={errors.industryOther}>
                {(a) => (
                  <TextInput
                    {...a}
                    value={brand.industryOther || ''}
                    onChange={(e) => set('industryOther', e.target.value)}
                    maxLength={120}
                  />
                )}
              </Field>
            </div>
          )}
          <Field label="About your brand" optional helper="What you do and what makes you different.">
            {(a) => (
              <TextArea
                {...a}
                value={brand.about || ''}
                onChange={(e) => set('about', e.target.value)}
                placeholder="e.g. A volunteer-run food bank serving 3,000 families a month in east LA."
                maxLength={1500}
              />
            )}
          </Field>
          <Field label="Audience" optional helper="Who you want to reach. Not sure? Give your best guess.">
            {(a) => (
              <TextArea
                {...a}
                value={brand.audience || ''}
                onChange={(e) => set('audience', e.target.value)}
                placeholder="e.g. College students and young professionals nearby who want to volunteer."
                maxLength={1500}
              />
            )}
          </Field>
        </div>
      </section>

      <section className="m-card m-card-soft m-reveal" style={{ '--i': 1 }} aria-labelledby="m-goals">
        <h2 className="m-card-title" id="m-goals">
          Set some goals
        </h2>
        <div className="m-form">
          <div data-field="goalPick">
            <Field label="Campaign goal" error={errors.goalPick}>
              {(a) => (
                <Select
                  {...a}
                  options={[...GOALS, 'Other']}
                  placeholder="Select a goal"
                  value={brand.goalPick || ''}
                  onChange={(e) => set('goalPick', e.target.value)}
                />
              )}
            </Field>
          </div>
          {brand.goalPick === 'Other' && (
            <div data-field="goalOther" className="m-reveal-quick">
              <Field label="Your goal" error={errors.goalOther}>
                {(a) => (
                  <TextInput
                    {...a}
                    value={brand.goalOther || ''}
                    onChange={(e) => set('goalOther', e.target.value)}
                    maxLength={200}
                  />
                )}
              </Field>
            </div>
          )}

          <button
            type="button"
            className="m-disclosure"
            aria-expanded={more}
            aria-controls="m-more"
            onClick={() => setMore(!more)}
          >
            <Icon name="chevron" />
            Audience and team details <span className="m-optional">Optional</span>
          </button>
          {more && (
            <div id="m-more" className="m-form m-reveal-quick">
              <fieldset className="m-fieldset">
                <legend className="m-label">Audience age</legend>
                <Chips
                  label="Audience age"
                  options={AGES}
                  value={brand.demographics?.ages || []}
                  onChange={(v) => setIn('demographics', 'ages', v)}
                />
              </fieldset>
              <Field label="Location" helper="Countries, cities or regions.">
                {(a) => (
                  <TextInput
                    {...a}
                    value={brand.demographics?.location || ''}
                    onChange={(e) => setIn('demographics', 'location', e.target.value)}
                    placeholder="e.g. Los Angeles, United States"
                    maxLength={200}
                  />
                )}
              </Field>
              <fieldset className="m-fieldset">
                <legend className="m-label">Communities they’re part of</legend>
                <Chips
                  label="Communities"
                  options={COMMUNITIES}
                  value={brand.demographics?.communities || []}
                  onChange={(v) => setIn('demographics', 'communities', v)}
                />
              </fieldset>
              <fieldset className="m-fieldset">
                <legend className="m-label">Team size</legend>
                <Chips
                  label="Team size"
                  multiple={false}
                  options={TEAM_SIZES}
                  value={brand.team?.size || ''}
                  onChange={(v) => setIn('team', 'size', v)}
                />
              </fieldset>
              <fieldset className="m-fieldset">
                <legend className="m-label">Tools you have</legend>
                <Chips
                  label="Tools"
                  options={TOOLS}
                  value={brand.team?.tools || []}
                  onChange={(v) => setIn('team', 'tools', v)}
                />
              </fieldset>
              <fieldset className="m-fieldset">
                <legend className="m-label">Skills on your team</legend>
                <Chips
                  label="Skills"
                  options={SKILLS}
                  value={brand.team?.skills || []}
                  onChange={(v) => setIn('team', 'skills', v)}
                />
              </fieldset>
              <Field label="Anything else" optional>
                {(a) => (
                  <TextInput
                    {...a}
                    value={brand.team?.other || ''}
                    onChange={(e) => setIn('team', 'other', e.target.value)}
                    placeholder="e.g. We have a drone, but only weekends to film"
                    maxLength={300}
                  />
                )}
              </Field>
            </div>
          )}
        </div>
        <div className="m-actions m-sticky-cta">
          <Button type="submit" icon={submitIcon}>
            {submitLabel}
          </Button>
        </div>
      </section>
    </form>
  )
}

/** The brand form's fields → what the server expects. */
export function brandPayload(b) {
  return {
    name: (b.name || '').trim(),
    industry: b.industryPick === 'Other' ? (b.industryOther || '').trim() : b.industryPick,
    about: b.about || '',
    audience: b.audience || '',
    demographics: b.demographics || {},
    goal: b.goalPick === 'Other' ? (b.goalOther || '').trim() : b.goalPick,
    team: b.team || {},
  }
}

/* ---------- 3. Breakdown ---------- */

function RefCard({ r, actions }) {
  const s = r.stats || {}
  const stats = [
    ['Views', compact(s.view_count)],
    ['Likes', compact(s.like_count)],
    ['Comments', compact(s.comment_count)],
    ['Shares', compact(s.repost_count)],
    ['Engagement', s.engagement_rate != null ? `${s.engagement_rate}%` : null],
  ].filter(([, v]) => v != null)
  return (
    <article className="m-card m-ref m-reveal" style={{ '--i': 0 }}>
      <div className="m-thumb m-thumb-lg">{r.thumb && <img src={img(r.thumb)} alt="" />}</div>
      <div className="m-ref-body">
        <p className="m-overline">
          {r.platform} · {mmss(r.duration)}
          {r.creator && ` · ${r.creator}`}
        </p>
        <h2 className="m-card-title">{r.title}</h2>
        <p className="m-body">{r.summary}</p>
        {r.tags?.length > 0 && (
          <ul className="m-tags" aria-label="Tags">
            {r.tags.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        )}
        {stats.length > 0 && (
          <dl className="m-stats">
            {stats.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="m-row">
          <a className="m-link" href={r.url} target="_blank" rel="noreferrer">
            Open on {r.platform}
            <Icon name="external" size={16} />
          </a>
          {actions}
        </div>
      </div>
    </article>
  )
}

function ElementCard({ e, n, r, playing, onPlay }) {
  const label = ELEMENT_LABELS[e.key]
  return (
    <li className="m-element m-reveal" style={{ '--i': n + 1 }}>
      <div className="m-element-head">
        <span className="m-num" aria-hidden="true">
          {n + 1}
        </span>
        <h3>{label}</h3>
        <span className="m-time">
          {mmss(e.start)}–{mmss(e.end)}
        </span>
      </div>
      <div className="m-element-body">
        <PartMedia r={r} part={e} label={label} playing={playing} onPlay={onPlay} />
        <div className="m-explain">
          <h4>What happens</h4>
          <p>{e.what}</p>
          <h4>Why it works</h4>
          <p>{e.why}</p>
        </div>
      </div>
    </li>
  )
}

export function BreakdownView({ r, saved, onSave, footer }) {
  const [playing, setPlaying] = useState(null) // one part plays at a time
  return (
    <>
      <RefCard r={r} actions={onSave && <StarButton on={saved} onClick={onSave} label="breakdown" />} />
      <section className="m-section m-card-soft m-panel" aria-labelledby="m-bd">
        <h2 className="m-card-title" id="m-bd">
          Breakdown
        </h2>
        <ol className="m-elements">
          {r.elements.map((e, i) => (
            <ElementCard key={e.key} e={e} n={i} r={r} playing={playing === i} onPlay={() => setPlaying(i)} />
          ))}
        </ol>
      </section>
      <section className="m-section m-card m-reveal" style={{ '--i': 7 }} aria-labelledby="m-pat">
        <h2 className="m-card-title" id="m-pat">
          Patterns
        </h2>
        <p className="m-body m-muted">What you can see and count in this video. No guesses about why.</p>
        <ul className="m-patterns">
          {r.patterns.map((p) => (
            <li key={p.observation}>
              <p className="m-pattern">{p.observation}</p>
              <p className="m-evidence">{p.evidence}</p>
            </li>
          ))}
        </ul>
        {r.comment_themes?.length > 0 && (
          <>
            <h3 className="m-subhead">What commenters talk about</h3>
            <ul className="m-tags">
              {r.comment_themes.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </>
        )}
      </section>
      {footer}
    </>
  )
}

/** Progress while the server works: the real stage from the server, plus skeletons in the final layout. */
export function BreakdownLoading({ stage, startedAt }) {
  const elapsed = useElapsed(startedAt)
  const current = STAGES.findIndex(([k]) => k === stage)
  return (
    <>
      <div className="m-card m-progress" role="status" aria-live="polite">
        <ol className="m-steps">
          {STAGES.map(([k, label], i) => (
            <li key={k} className={i < current ? 'is-done' : i === current ? 'is-on' : ''}>
              <span className="m-step-mark">{i < current ? <Icon name="check" size={16} /> : null}</span>
              {label}
            </li>
          ))}
        </ol>
        <p className="m-hint">
          {stage === 'queued' || stage === 'waking' ? 'Starting up.' : `${elapsed}s · usually takes 30 to 90 seconds.`}{' '}
          You can leave. It keeps going, and it’ll be under Your videos.
        </p>
      </div>
      <div className="m-card m-ref" aria-hidden="true">
        <div className="m-thumb m-thumb-lg m-skel" />
        <div className="m-ref-body">
          <div className="m-skel m-skel-line" style={{ width: '30%' }} />
          <div className="m-skel m-skel-title" />
          <div className="m-skel m-skel-line" />
          <div className="m-skel m-skel-line" style={{ width: '70%' }} />
        </div>
      </div>
      <div className="m-section m-card-soft m-panel" aria-hidden="true">
        <ol className="m-elements">
          {[0, 1, 2].map((i) => (
            <li key={i} className="m-element">
              <div className="m-skel m-skel-line" style={{ width: '20%' }} />
              <div className="m-element-body">
                <div className="m-thumb m-skel" />
                <div className="m-explain">
                  <div className="m-skel m-skel-line" />
                  <div className="m-skel m-skel-line" />
                  <div className="m-skel m-skel-line" style={{ width: '60%' }} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}

/* ---------- 4. Scripts ---------- */

function scriptText(v) {
  const rows = v.beats.map((b) => `${b.time} ${b.beat}\nShot: ${b.shot}\nOn screen: ${b.on_screen}\nAudio: ${b.audio}`)
  return [
    v.title,
    v.angle,
    '',
    ...rows.flatMap((r) => [r, '']),
    `Caption: ${v.caption}`,
    `Call to action: ${v.cta}`,
    v.hashtags.map((h) => '#' + h).join(' '),
  ].join('\n')
}

export function ScriptView({ v, saved, onSave, onCopy, onEdit, onReset }) {
  const [editing, setEditing] = useState(false)
  if (editing)
    return (
      <ScriptEditor
        v={v}
        onCancel={() => setEditing(false)}
        onSave={(next) => {
          onEdit(next)
          setEditing(false)
        }}
      />
    )
  return (
    <article className="m-card m-script">
      <div className="m-script-head">
        <div>
          <p className="m-overline">
            About {v.length_seconds} seconds{v.edited && ' · Edited'}
          </p>
          <h2 className="m-card-title">{v.title}</h2>
          <p className="m-body">{v.angle}</p>
        </div>
        <div className="m-row m-script-actions">
          {onEdit && (
            <Button variant="outline" iconLeft="edit" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          {onCopy && (
            <Button variant="outline" iconLeft="copy" onClick={() => onCopy(scriptText(v))}>
              Copy
            </Button>
          )}
          {onSave && <StarButton on={saved} onClick={onSave} label="script" />}
        </div>
      </div>
      {v.why_it_fits && (
        <div className="m-why">
          <p>
            <strong>Why it fits.</strong> {v.why_it_fits}
          </p>
          <p>
            <strong>What you need.</strong> {v.needs}
          </p>
        </div>
      )}
      <div className="m-table-wrap">
        <table className="m-table">
          <thead>
            <tr>
              <th scope="col">Beat</th>
              <th scope="col">Shot</th>
              <th scope="col">On screen</th>
              <th scope="col">Audio</th>
            </tr>
          </thead>
          <tbody>
            {v.beats.map((b, i) => (
              <tr key={i}>
                <th scope="row">
                  <span className="m-beat">{b.beat}</span>
                  <span className="m-time">{b.time}</span>
                </th>
                <td data-label="Shot">{b.shot}</td>
                <td data-label="On screen">{b.on_screen}</td>
                <td data-label="Audio">{b.audio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="m-post">
        <div>
          <h3 className="m-subhead">Caption</h3>
          <p className="m-body">{v.caption}</p>
          {v.hashtags?.length > 0 && <p className="m-hashtags">{v.hashtags.map((h) => '#' + h).join(' ')}</p>}
        </div>
        <div>
          <h3 className="m-subhead">Call to action</h3>
          <p className="m-body">{v.cta}</p>
        </div>
      </div>
      {v.edited && onReset && (
        <div className="m-row">
          <Button variant="ghost" iconLeft="refresh" onClick={onReset}>
            Undo my edits
          </Button>
        </div>
      )}
    </article>
  )
}

const BEAT_FIELDS = [
  ['beat', 'Beat'],
  ['time', 'Time'],
  ['shot', 'Shot'],
  ['on_screen', 'On screen'],
  ['audio', 'Audio'],
]

/** Every part of a script as plain fields. Beats can be added, removed and reordered. */
function ScriptEditor({ v, onSave, onCancel }) {
  const [d, setD] = useState(() => ({ ...v, beats: v.beats.map((b) => ({ ...b })), tags: v.hashtags.join(' ') }))
  const set = (k, val) => setD((x) => ({ ...x, [k]: val }))
  const setBeat = (i, k, val) =>
    setD((x) => ({ ...x, beats: x.beats.map((b, j) => (j === i ? { ...b, [k]: val } : b)) }))
  const moveBeat = (i, by) =>
    setD((x) => {
      const beats = [...x.beats]
      ;[beats[i], beats[i + by]] = [beats[i + by], beats[i]]
      return { ...x, beats }
    })
  const removeBeat = (i) => setD((x) => ({ ...x, beats: x.beats.filter((_, j) => j !== i) }))
  const addBeat = () =>
    setD((x) => ({ ...x, beats: [...x.beats, { beat: '', time: '', shot: '', on_screen: '', audio: '' }] }))

  function save(e) {
    e.preventDefault()
    const { tags, ...rest } = d
    onSave({
      ...rest,
      length_seconds: Math.max(1, parseInt(d.length_seconds, 10) || v.length_seconds),
      beats: d.beats.filter((b) => Object.values(b).some((x) => String(x).trim())),
      hashtags: tags
        .split(/[\s,]+/)
        .map((t) => t.replace(/^#/, ''))
        .filter(Boolean),
      edited: true,
      original: v.original || v,
    })
  }

  const text = (label, k, rows = 2) => (
    <Field label={label}>
      {(a) => <TextArea {...a} rows={rows} value={d[k]} onChange={(e) => set(k, e.target.value)} />}
    </Field>
  )

  return (
    <form className="m-card m-script m-editor" onSubmit={save} onKeyDown={(e) => e.key === 'Escape' && onCancel()}>
      <div className="m-script-head">
        <h2 className="m-card-title">Edit script</h2>
        <div className="m-row m-script-actions">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" iconLeft="check">
            Save changes
          </Button>
        </div>
      </div>
      <div className="m-form">
        <Field label="Title">
          {(a) => <TextInput {...a} autoFocus value={d.title} onChange={(e) => set('title', e.target.value)} />}
        </Field>
        {text('Angle', 'angle')}
        <Field label="Length in seconds">
          {(a) => (
            <TextInput
              {...a}
              type="number"
              min={1}
              inputMode="numeric"
              value={d.length_seconds}
              onChange={(e) => set('length_seconds', e.target.value)}
            />
          )}
        </Field>
      </div>
      <h3 className="m-subhead">Beats</h3>
      <ol className="m-beats-edit">
        {d.beats.map((b, i) => (
          <li key={i} className="m-beat-edit">
            <div className="m-beat-edit-head">
              <span className="m-num" aria-hidden="true">
                {i + 1}
              </span>
              <div className="m-row">
                <button
                  type="button"
                  className="m-icon-btn"
                  aria-label={`Move beat ${i + 1} up`}
                  disabled={i === 0}
                  onClick={() => moveBeat(i, -1)}
                >
                  <Icon name="up" />
                </button>
                <button
                  type="button"
                  className="m-icon-btn"
                  aria-label={`Move beat ${i + 1} down`}
                  disabled={i === d.beats.length - 1}
                  onClick={() => moveBeat(i, 1)}
                >
                  <Icon name="down" />
                </button>
                <button
                  type="button"
                  className="m-icon-btn"
                  aria-label={`Remove beat ${i + 1}`}
                  disabled={d.beats.length <= 1}
                  onClick={() => removeBeat(i)}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>
            <div className="m-beat-grid">
              {BEAT_FIELDS.map(([k, label]) => (
                <Field key={k} label={label}>
                  {(a) =>
                    k === 'beat' || k === 'time' ? (
                      <TextInput {...a} value={b[k]} onChange={(e) => setBeat(i, k, e.target.value)} />
                    ) : (
                      <TextArea {...a} rows={2} value={b[k]} onChange={(e) => setBeat(i, k, e.target.value)} />
                    )
                  }
                </Field>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <div>
        <Button variant="outline" iconLeft="plus" onClick={addBeat}>
          Add a beat
        </Button>
      </div>
      <div className="m-form">
        {text('Caption', 'caption', 3)}
        <Field label="Hashtags" helper="Separate with spaces or commas.">
          {(a) => <TextInput {...a} value={d.tags} onChange={(e) => set('tags', e.target.value)} />}
        </Field>
        {text('Call to action', 'cta')}
      </div>
      <div className="m-row m-editor-foot">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" iconLeft="check">
          Save changes
        </Button>
      </div>
    </form>
  )
}

export function ScriptsLoading({ brandName, startedAt }) {
  const elapsed = useElapsed(startedAt)
  return (
    <>
      <div className="m-card m-progress" role="status" aria-live="polite">
        <p className="m-body">
          <span className="m-dot" /> Writing 3 scripts for {brandName || 'your brand'}…
        </p>
        <p className="m-hint">
          {elapsed}s · usually takes 30 to 60 seconds. You can leave. It keeps going, and it’ll be under Your videos.
        </p>
      </div>
      <div className="m-card" aria-hidden="true">
        <div className="m-skel m-skel-line" style={{ width: '25%' }} />
        <div className="m-skel m-skel-title" />
        <div className="m-skel m-skel-line" />
        <div className="m-skel m-skel-block" />
      </div>
    </>
  )
}

export function ScriptsTabs({ variations, active, setActive }) {
  const ref = useRef(null)
  const first = useRef(true)
  // on mobile the tabs scroll sideways: keep the active one in view (sideways only, never the page)
  useEffect(() => {
    const row = ref.current
    const tab = row?.children[active]
    const instant = first.current || matchMedia('(prefers-reduced-motion: reduce)').matches
    first.current = false
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return
    const left = tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2
    row.scrollTo({ left, behavior: instant ? 'instant' : 'smooth' })
  }, [active])
  return (
    <div className="m-tabs" role="tablist" aria-label="Script variations" ref={ref}>
      {variations.map((v, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          id={`m-tab-${i}`}
          aria-selected={active === i}
          aria-controls="m-tabpanel"
          className={active === i ? 'is-on' : ''}
          onClick={() => setActive(i)}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
            if (!d) return
            const next = (active + d + variations.length) % variations.length
            setActive(next)
            document.getElementById(`m-tab-${next}`)?.focus()
          }}
          tabIndex={active === i ? 0 : -1}
        >
          <span className="m-tab-n">
            <span className="m-sr">Variation </span>
            {i + 1}
          </span>
          <span className="m-tab-title">{v.title}</span>
        </button>
      ))}
    </div>
  )
}

/* ---------- 5. Saved ---------- */

export function SavedScreen({ items, onOpen, onRemove, onCreate }) {
  const scripts = items.filter((it) => it.type === 'script')
  const breakdowns = items.filter((it) => it.type !== 'script')
  return (
    <>
      <Header title="Your scripts">
        Scripts you saved, and breakdowns you starred. They’re stored on this device.
      </Header>
      {items.length === 0 ? (
        <div className="m-card m-empty m-reveal">
          <Icon name="star" size={32} />
          <h2 className="m-card-title">No scripts yet</h2>
          <p className="m-body m-muted">Save a script (or star a breakdown) and it shows up here.</p>
          <Button icon="arrowRight" onClick={onCreate}>
            Start with a reference
          </Button>
        </div>
      ) : (
        <>
          {scripts.length > 0 && <SavedList title="Scripts" items={scripts} onOpen={onOpen} onRemove={onRemove} />}
          {breakdowns.length > 0 && (
            <SavedList
              title="Breakdowns"
              items={breakdowns}
              onOpen={onOpen}
              onRemove={onRemove}
              offset={scripts.length}
            />
          )}
        </>
      )}
    </>
  )
}

function SavedList({ title, items, onOpen, onRemove, offset = 0 }) {
  return (
    <section className="m-section" aria-label={title}>
      <h2 className="m-subhead">{title}</h2>
      <ul className="m-saved">
        {items.map((it, i) => (
          <li key={it.id} className="m-card m-saved-item m-reveal" style={{ '--i': Math.min(i + offset, 8) }}>
            <button type="button" className="m-saved-open" onClick={() => onOpen(it)}>
              <span className="m-thumb">{it.ref.thumb && <img src={img(it.ref.thumb)} alt="" />}</span>
              <span className="m-saved-text">
                <span className="m-overline">
                  {it.type === 'script' ? `For ${it.brandName}` : it.ref.platform} ·{' '}
                  {new Date(it.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  {it.data?.edited && ' · Edited'}
                </span>
                <span className="m-saved-title">{it.type === 'script' ? it.data.title : it.ref.title}</span>
                <span className="m-muted">
                  {it.type === 'script' ? `From ${it.ref.title}` : it.ref.creator || it.ref.platform}
                </span>
              </span>
            </button>
            <button
              type="button"
              className="m-icon-btn"
              aria-label={`Delete ${it.type === 'script' ? it.data.title : it.ref.title}`}
              onClick={() => onRemove(it)}
            >
              <Icon name="trash" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
