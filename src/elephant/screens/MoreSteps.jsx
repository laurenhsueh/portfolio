// "Get more steps": shown when an open task is swiped up to full screen. Add more details, a voice
// note or a file, and pick from new suggested steps, the same way you did when creating it.
// Details and attachments are saved back onto the task.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon, Svg } from '../art/Art'
import { suggestBites } from '../bites'
import { canTranscribe, fmtTime, readFileText, saveAudio, useRecorder } from '../media'
import { uid } from '../model'
import { useApp } from '../ui'

export default function MoreSteps({ el }) {
  const { dispatch, toast } = useApp()
  const rec = useRecorder()
  const fileInput = useRef(null)
  const [reading, setReading] = useState(0)
  const details = el.details?.text || ''
  const attachments = useMemo(() => el.details?.attachments || [], [el.details])
  const [text, setText] = useState(details)

  // keep what you type on the task (after a short pause)
  useEffect(() => {
    if (text === details) return
    const t = setTimeout(
      () => dispatch({ type: 'updateElephant', id: el.id, patch: { details: { text, attachments } } }),
      500,
    )
    return () => clearTimeout(t)
  }, [text, details, attachments, el.id, dispatch])

  const addAttachment = (att) =>
    dispatch({
      type: 'updateElephant',
      id: el.id,
      patch: { details: { text, attachments: [...attachments, att] } },
    })

  const stopRecording = async () => {
    const res = await rec.stop()
    if (!res) return
    const id = uid()
    const audioKey = res.blob ? `voice-${id}` : null
    if (res.blob) await saveAudio(audioKey, res.blob)
    addAttachment({ id, type: 'voice', name: 'Voice note', text: res.transcript, seconds: res.seconds, audioKey })
  }
  const onFiles = async (ev) => {
    const files = [...ev.target.files]
    ev.target.value = ''
    setReading((n) => n + files.length)
    for (const f of files) {
      addAttachment({ id: uid(), type: 'file', name: f.name, text: await readFileText(f) })
      setReading((n) => n - 1)
    }
  }

  const taken = el.bites.map((b) => b.text)
  const suggestions = suggestBites({ name: el.name, details: text, attachments }, taken)
  const add = (t) => dispatch({ type: 'addBite', id: el.id, text: t })

  return (
    <div className="el-stack12 el-w100 el-moresteps">
      <h3 className="el-h3">Get more steps</h3>
      <div className="el-goal el-goal--compact">
        <textarea
          className="el-goal-details"
          placeholder="Add more details for better steps"
          aria-label="More details"
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {rec.state === 'recording' && (
          <>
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
            {canTranscribe && <p className="el-caption el-secondary el-livetext">{rec.transcript || 'Listening…'}</p>}
          </>
        )}
        <div className="el-chips">
          {attachments.map((a) => (
            <span key={a.id} className="el-chip el-chip--att">
              <Svg art={a.type === 'voice' ? Icon.mic : Icon.upload} className="el-icon16" />
              <span className="el-ellipsis">{a.name}</span>
            </span>
          ))}
          {reading > 0 && <span className="el-chip el-chip--att is-loading">Reading file…</span>}
          {rec.state !== 'recording' && (
            <>
              <button type="button" className="el-chip" onClick={() => fileInput.current.click()}>
                <Svg art={Icon.upload} className="el-icon16 el-icon-default" />
                Add files
              </button>
              <button type="button" className="el-chip" onClick={rec.start}>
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

      <div className="el-sugghead">
        <Svg art={Icon.ai} className="el-icon14" />
        <h3 className="el-h3 el-grow">Suggested steps</h3>
        {suggestions.length > 0 && (
          <button
            type="button"
            className="el-textbtn"
            onClick={() => {
              suggestions.forEach(add)
              toast(`Added ${suggestions.length} steps`)
            }}
          >
            Add all
          </button>
        )}
      </div>
      {suggestions.length ? (
        suggestions.map((t) => (
          <button type="button" key={t} className="el-row el-row--sugg" onClick={() => add(t)}>
            <span className="el-addcircle">
              <Svg art={Icon.plus} className="el-icon16" />
            </span>
            <span className="el-body el-secondary el-grow">{t}</span>
          </button>
        ))
      ) : (
        <p className="el-body2 el-disabled">Add details to get more suggested steps</p>
      )}
    </div>
  )
}
