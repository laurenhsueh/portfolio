// New task (or a group's shared task): name it, add details (typed, a voice note, or files) for
// better suggested steps, pick steps, then due date, colour and style on "Almost ready".
// In the code a task is an "elephant" and a step a "bite".
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, STYLE_ICON, Svg } from '../art/Art'
import { findDue, suggestBites } from '../bites'
import { canTranscribe, deleteAudio, fmtTime, loadAudio, readFileText, saveAudio, useRecorder } from '../media'
import { COLOR_KEYS, COLORS, STYLES, formatDue, newElephant, uid } from '../model'
import { newGroup } from '../groups'
import { Tour } from '../tour'
import {
  BackHeader,
  BigCard,
  Button,
  DateOverlay,
  Footer,
  Grip,
  Sheet,
  SortableList,
  moveItem,
  textKeys,
  useApp,
} from '../ui'

const EMPTY = { name: '', details: '', attachments: [], bites: [], due: null, color: 'tan', style: 'elephant' }

export default function Create({ params = {}, group = false }) {
  const { state, dispatch, nav, toast, snapshot } = useApp()
  const first = Boolean(params.first)
  const [d, setD] = useState(EMPTY)
  const [step, setStep] = useState('bites')
  const set = (patch) => setD((x) => ({ ...x, ...patch }))

  const leave = () => {
    d.attachments.forEach((a) => a.audioKey && deleteAudio(a.audioKey))
    nav.pop()
  }

  const create = () => {
    const snap = snapshot()
    if (group) {
      const g = newGroup({
        name: d.name.trim(),
        due: d.due,
        color: d.color,
        style: d.style,
        steps: d.bites,
        details: d.details,
      })
      dispatch({ type: 'addGroup', group: g })
      nav.reset('groups')
      nav.push('group', { id: g.id })
      return
    }
    const e = newElephant({
      name: d.name.trim(),
      due: d.due,
      color: d.color,
      style: d.style,
      bites: d.bites.map((text) => ({ id: uid(), text, done: false, doneAt: null })),
      details: {
        text: d.details,
        attachments: d.attachments.map(({ id, type, name, text, seconds, audioKey }) => ({
          id,
          type,
          name,
          text,
          seconds,
          audioKey,
        })),
      },
    })
    dispatch({ type: 'addElephant', elephant: e })
    if (!state.tips['first-step'] && e.bites.length) {
      // your first task: open it straight away and spotlight the first step
      nav.reset('home', { open: e.id })
      dispatch({ type: 'tour', step: 'first-step', tipFor: e.id })
    } else {
      nav.reset('home')
      toast(`${e.name} created`, snap)
    }
  }

  const title = group ? 'New group task' : first ? 'Your first big task' : 'New task'
  return step === 'bites' ? (
    <BitesStep
      d={d}
      set={set}
      setD={setD}
      title={title}
      group={group}
      first={first}
      onBack={leave}
      onNext={() => setStep('ready')}
    />
  ) : (
    <ReadyStep
      d={d}
      set={set}
      onBack={() => setStep('bites')}
      onCreate={create}
      cta={group ? 'Create group' : 'Create task'}
    />
  )
}

function useDebounced(value, ms) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function BitesStep({ d, set, setD, title, group, first, onBack, onNext }) {
  const { state, dispatch } = useApp()
  // first task: spotlight the name, then voice/files
  useEffect(() => {
    if (first && !state.tips.name) dispatch({ type: 'tour', step: 'name' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const nameDone = () => {
    if (state.tour === 'name' && d.name.trim()) dispatch({ type: 'tour', step: state.tips.details ? null : 'details' })
  }
  const tipSeen = () => state.tour === 'details' && dispatch({ type: 'tour', step: null })
  const rec = useRecorder()
  const fileInput = useRef(null)
  const [own, setOwn] = useState(null) // text while adding your own bite
  const ownRef = useRef(null)
  // Return or tapping away adds what you typed (once) and closes the field
  const commitOwn = () => {
    const t = ownRef.current?.trim()
    ownRef.current = null
    if (t) setD((x) => ({ ...x, bites: [...x.bites, t] }))
    setOwn(null)
  }
  const [reading, setReading] = useState(0)
  const [openAtt, setOpenAtt] = useState(null)
  const detailsRef = useRef(null)

  const source = useMemo(
    () => ({ name: d.name, details: d.details, attachments: d.attachments }),
    [d.name, d.details, d.attachments],
  )
  const settled = useDebounced(source, 700)
  const building = source !== settled || reading > 0 || rec.state === 'recording'
  const hasInput = Boolean(d.details.trim() || d.attachments.some((a) => a.text))
  const suggestions = useMemo(
    () => (settled.name.trim() || hasInput ? suggestBites(settled, d.bites) : []),
    [settled, d.bites, hasInput],
  )

  // grow the details box with its text
  useEffect(() => {
    const t = detailsRef.current
    if (!t) return
    t.style.height = 'auto'
    t.style.height = `${t.scrollHeight}px`
  }, [d.details])

  const addBite = (text) => set({ bites: [...d.bites, text] })
  const removeAtt = (a) => {
    if (a.audioKey) deleteAudio(a.audioKey)
    set({ attachments: d.attachments.filter((x) => x.id !== a.id) })
    setOpenAtt(null)
  }

  const stopRecording = async () => {
    const res = await rec.stop()
    if (!res) return
    const id = uid()
    const audioKey = res.blob ? `voice-${id}` : null
    if (res.blob) await saveAudio(audioKey, res.blob)
    set({
      attachments: [
        ...d.attachments,
        { id, type: 'voice', name: 'Voice note', text: res.transcript, seconds: res.seconds, audioKey },
      ],
    })
  }

  const onFiles = async (ev) => {
    const files = [...ev.target.files]
    ev.target.value = ''
    setReading((n) => n + files.length)
    for (const f of files) {
      const text = await readFileText(f)
      const att = { id: uid(), type: 'file', name: f.name, text }
      setD((x) => ({ ...x, attachments: [...x.attachments, att] }))
      setReading((n) => n - 1)
    }
  }

  const current = d.attachments.find((a) => a.id === openAtt)

  return (
    <div className="el-screen el-pad el-between">
      <div className="el-stack16">
        <BackHeader title={title} onBack={onBack} />
        <p className="el-body2 el-secondary">
          {group
            ? 'One big task you’ll split with friends.'
            : 'Something that feels too big to start. We’ll break it into steps.'}
        </p>

        <div className="el-goal">
          <div className="el-stack12">
            <input
              className="el-goal-name"
              placeholder={group ? 'e.g. Bio group project' : 'e.g. History paper'}
              aria-label="Task name"
              value={d.name}
              maxLength={40}
              onChange={(e) => set({ name: e.target.value })}
              onBlur={nameDone}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              autoFocus={!d.name && location.search !== '?try'}
              data-tip="name"
            />
            <textarea
              ref={detailsRef}
              className="el-goal-details"
              placeholder="Add details for better steps"
              aria-label="Details"
              rows={1}
              value={d.details}
              onChange={(e) => set({ details: e.target.value })}
            />
          </div>

          {rec.state === 'recording' ? (
            <div className="el-recbar" role="group" aria-label="Recording">
              <span className="el-recdot" aria-hidden />
              <span className="el-wave el-wave--live" aria-hidden>
                {rec.levels.map((l, i) => (
                  <i key={i} style={{ height: `${Math.round(4 + l * 18)}px` }} />
                ))}
              </span>
              <span className="el-caption el-secondary">{fmtTime(rec.seconds)}</span>
              <button type="button" className="el-recdone" onClick={stopRecording}>
                Done
              </button>
            </div>
          ) : null}
          {rec.state === 'recording' && canTranscribe && (
            <p className="el-caption el-secondary el-livetext">{rec.transcript || 'Listening…'}</p>
          )}

          <div className="el-chips" data-tip="details">
            {d.attachments.map((a) => (
              <span key={a.id} className="el-chip el-chip--att">
                <button type="button" className="el-chip-main" onClick={() => setOpenAtt(a.id)}>
                  <Svg art={a.type === 'voice' ? Icon.mic : Icon.upload} className="el-icon16" />
                  <span className="el-ellipsis">{a.name}</span>
                </button>
                <button
                  type="button"
                  className="el-chip-x"
                  aria-label={`Remove ${a.name}`}
                  onClick={() => removeAtt(a)}
                >
                  <Svg art={Icon.close} className="el-icon12" />
                </button>
              </span>
            ))}
            {reading > 0 && <span className="el-chip el-chip--att is-loading">Reading file…</span>}
            {rec.state !== 'recording' && (
              <>
                <button
                  type="button"
                  className="el-chip"
                  onClick={() => {
                    tipSeen()
                    fileInput.current.click()
                  }}
                >
                  <Svg art={Icon.upload} className="el-icon16 el-icon-default" />
                  Add files
                </button>
                <button
                  type="button"
                  className="el-chip"
                  onClick={() => {
                    tipSeen()
                    rec.start()
                  }}
                >
                  <Svg art={Icon.mic} className="el-icon16 el-icon-default" />
                  Record
                </button>
              </>
            )}
            <input
              ref={fileInput}
              type="file"
              hidden
              multiple
              accept=".pdf,.txt,.md,.rtf,.csv,.doc,.docx,image/*"
              onChange={onFiles}
            />
          </div>
          {rec.state === 'denied' && (
            <p className="el-caption el-accent">Microphone access was blocked. You can type your details instead.</p>
          )}
        </div>

        <h2 className="el-h3">Steps ({d.bites.length})</h2>
        {d.bites.length > 0 && (
          <SortableList
            items={d.bites}
            keyOf={(_, i) => textKeys(d.bites)[i]}
            onMove={(from, to) => setD((x) => ({ ...x, bites: moveItem(x.bites, from, to) }))}
            renderItem={(b, i, handle) => (
              <div className="el-row el-row--bite">
                <button
                  type="button"
                  className="el-grip"
                  aria-label={`Move ${b}. Drag, or use the arrow keys.`}
                  {...handle}
                >
                  <Grip />
                </button>
                <span className="el-body el-grow">{b}</span>
                <button
                  type="button"
                  className="el-row-x"
                  aria-label={`Remove ${b}`}
                  onClick={() => set({ bites: d.bites.filter((_, j) => j !== i) })}
                >
                  <Svg art={Icon.close} className="el-icon16" />
                </button>
              </div>
            )}
          />
        )}
        {own === null ? (
          <button
            type="button"
            className="el-row el-row--own"
            onClick={() => {
              ownRef.current = ''
              setOwn('')
            }}
          >
            <Svg art={Icon.plus} className="el-icon20" />
            <span className="el-label">Add your own step</span>
          </button>
        ) : (
          <form
            className="el-row el-row--own"
            onSubmit={(e) => {
              // Return does the same as tapping away: add it, then "Add your own step" again below
              e.preventDefault()
              commitOwn()
            }}
          >
            <Svg art={Icon.plus} className="el-icon20" />
            <input
              className="el-row-input"
              placeholder="Your step"
              aria-label="Your step"
              autoFocus
              value={own}
              onChange={(e) => {
                ownRef.current = e.target.value
                setOwn(e.target.value)
              }}
              onBlur={commitOwn}
            />
          </form>
        )}

        <div className="el-sugghead">
          <Svg art={Icon.ai} className="el-icon14" />
          <h2 className="el-h3 el-grow">Suggested steps</h2>
          {suggestions.length > 0 && !building && (
            <button type="button" className="el-textbtn" onClick={() => set({ bites: [...d.bites, ...suggestions] })}>
              Add all
            </button>
          )}
        </div>
        {building && (d.name.trim() || hasInput || reading || rec.state === 'recording') ? (
          <div className="el-stack8" aria-label="Finding bites">
            {[0, 1, 2].map((i) => (
              <div key={i} className="el-row el-row--sugg el-skeleton" />
            ))}
          </div>
        ) : suggestions.length ? (
          <div className="el-stack8">
            {suggestions.map((s) => (
              <button type="button" key={s} className="el-row el-row--sugg" onClick={() => addBite(s)}>
                <span className="el-addcircle">
                  <Svg art={Icon.plus} className="el-icon16" />
                </span>
                <span className="el-body el-secondary el-grow">{s}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="el-body2 el-disabled">Add details to get suggested steps</p>
        )}
      </div>

      <Footer>
        {/* a task needs a name and at least one step */}
        {d.name.trim() && !d.bites.length && (
          <p className="el-caption el-secondary el-center">Add at least one step to continue.</p>
        )}
        <Button onClick={onNext} disabled={!d.name.trim() || !d.bites.length}>
          Next
        </Button>
      </Footer>

      <Tour />

      <AttachmentSheet att={current} onClose={() => setOpenAtt(null)} onRemove={removeAtt} />
    </div>
  )
}

const WAVE = [6, 12, 18, 10, 22, 14, 8, 16, 20, 12, 6, 14, 18, 8, 12, 6, 10, 16, 8, 12]

function VoicePlayer({ att }) {
  const [url, setUrl] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const audio = useRef(null)
  useEffect(() => {
    let u
    if (att.audioKey)
      loadAudio(att.audioKey).then((blob) => {
        if (blob) setUrl((u = URL.createObjectURL(blob)))
      })
    return () => u && URL.revokeObjectURL(u)
  }, [att.audioKey])
  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) a.play()
    else a.pause()
  }
  const progress = att.seconds ? t / att.seconds : 0
  return (
    <div className="el-player">
      <button
        type="button"
        className="el-play"
        onClick={toggle}
        disabled={!url}
        aria-label={playing ? 'Pause' : 'Play'}
      >
        {playing ? (
          <svg viewBox="0 0 32 32" aria-hidden>
            <circle cx="16" cy="16" r="16" fill="#6C7B58" />
            <rect x="11" y="10" width="3.5" height="12" rx="1" fill="#FAF8F7" />
            <rect x="17.5" y="10" width="3.5" height="12" rx="1" fill="#FAF8F7" />
          </svg>
        ) : (
          <Svg art={Icon.play} />
        )}
      </button>
      <span className="el-wave" aria-hidden>
        {WAVE.map((h, i) => (
          <i key={i} style={{ height: h, opacity: i / WAVE.length <= progress ? 1 : playing || progress ? 0.35 : 1 }} />
        ))}
      </span>
      <span className="el-caption el-secondary">{fmtTime(playing || t ? t : att.seconds || 0)}</span>
      {url && (
        <audio
          ref={audio}
          src={url}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            setT(0)
          }}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        />
      )}
    </div>
  )
}

function AttachmentSheet({ att, onClose, onRemove }) {
  const last = useRef(att)
  if (att) last.current = att
  const a = att || last.current
  return (
    <Sheet open={Boolean(att)} onClose={onClose} label={a?.name}>
      {a && (
        <>
          <div className="el-sheettitle">
            <span className="el-sheeticon">
              <Svg art={a.type === 'voice' ? Icon.mic : Icon.upload} className="el-icon22" />
            </span>
            <h2 className="el-h2 el-grow el-ellipsis">{a.name}</h2>
          </div>
          {a.type === 'voice' ? (
            <>
              <VoicePlayer att={a} />
              <div className="el-stack4 el-w100">
                <p className="el-caption el-secondary">Transcript</p>
                <p className="el-body">
                  {a.text ||
                    (canTranscribe
                      ? 'No words were picked up. Try again closer to the mic, or type your details.'
                      : 'This browser can’t make transcripts. Chrome, Edge and Safari can, or type your details instead.')}
                </p>
              </div>
            </>
          ) : (
            <div className="el-doc">
              {a.text ? (
                <p className="el-body2 el-pre">{a.text.slice(0, 1200)}</p>
              ) : (
                <p className="el-body2 el-secondary">
                  No text could be read from this file. Suggested steps use your details and any PDF or text files.
                </p>
              )}
              <div className="el-doc-fade" />
            </div>
          )}
          <Footer>
            <Button kind="secondary" onClick={() => onRemove(a)}>
              {a.type === 'voice' ? 'Delete' : 'Remove'}
            </Button>
          </Footer>
        </>
      )}
    </Sheet>
  )
}

function ReadyStep({ d, set, onBack, onCreate, cta }) {
  const found = useMemo(
    () => findDue([d.details, ...d.attachments.filter((a) => a.type === 'voice').map((a) => a.text)].join(' \n')),
    [d.details, d.attachments],
  )
  // a due date mentioned in the details fills in the first time you get here
  useEffect(() => {
    if (!d.due && found) set({ due: found })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const preview = {
    name: d.name,
    due: d.due,
    color: d.color,
    style: d.style,
    bites: d.bites.map((text) => ({ text, done: false })),
    finishedAt: null,
  }

  return (
    <div className="el-screen el-pad el-between">
      <div className="el-stack16">
        <BackHeader title="Almost ready" onBack={onBack} />
        <p className="el-body2 el-secondary">Make it yours: pick a color and an animal for this task.</p>
        <div className="el-previewframe">
          <BigCard e={preview} preview />
        </div>

        <div className="el-stack8">
          <p className="el-body2 el-secondary">Due</p>
          <div className="el-duefield">
            <span className={`el-input el-input--btn ${d.due ? '' : 'is-empty'}`} aria-hidden>
              {d.due ? formatDue(d.due) : 'Add a due date'}
            </span>
            <DateOverlay value={d.due} onChange={(due) => set({ due })} label="Due date" />
            {d.due && (
              <button
                type="button"
                className="el-duefield-x"
                aria-label="Clear due date"
                onClick={() => set({ due: null })}
              >
                <Svg art={Icon.close} className="el-icon16" />
              </button>
            )}
          </div>
        </div>

        <div className="el-stack8">
          <p className="el-body2 el-secondary" id="el-color-label">
            Color
          </p>
          <ColorPicker value={d.color} onChange={(color) => set({ color })} labelledBy="el-color-label" />
        </div>

        <div className="el-stack8">
          <p className="el-body2 el-secondary" id="el-style-label">
            Style
          </p>
          <StylePicker value={d.style} onChange={(style) => set({ style })} labelledBy="el-style-label" />
        </div>
      </div>
      <Footer>
        <Button onClick={onCreate}>{cta}</Button>
      </Footer>
    </div>
  )
}

export function StylePicker({ value, onChange, labelledBy }) {
  return (
    <div className="el-styles" role="radiogroup" aria-labelledby={labelledBy}>
      {STYLES.map((s) => (
        <button
          type="button"
          key={s}
          role="radio"
          aria-checked={value === s}
          className={`el-style ${value === s ? 'is-on' : ''}`}
          onClick={() => onChange(s)}
        >
          <Svg art={STYLE_ICON[s]} className={`el-style-icon el-style-icon--${s}`} />
          <span className="el-body2">{s.charAt(0).toUpperCase() + s.slice(1)}</span>
        </button>
      ))}
    </div>
  )
}

export function ColorPicker({ value, onChange, labelledBy }) {
  return (
    <div className="el-swatches" role="radiogroup" aria-labelledby={labelledBy}>
      {COLOR_KEYS.map((c) => (
        <button
          type="button"
          key={c}
          role="radio"
          aria-checked={value === c}
          aria-label={COLORS[c].label}
          className={`el-swatch ${value === c ? 'is-on' : ''}`}
          onClick={() => onChange(c)}
        >
          <span style={{ background: COLORS[c].surface }} />
        </button>
      ))}
    </div>
  )
}
