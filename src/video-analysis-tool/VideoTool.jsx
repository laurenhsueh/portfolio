// Video analysis tool: paste saved Instagram videos, get a breakdown of each, the content pillars they share,
// and ideas for your own brand. Unlisted: only reachable by direct link at #/garden/video-analysis-tool.
// The analysis runs on the server in ./server (see README); this page only talks to it.
// Flow, one step at a time: 1 Add videos → 2 Your brand → 3 Results (tabs: Pillars, Brand ideas, Patterns).
import { useEffect, useState } from 'react'
import './videoTool.css'
import { API_URL } from './config'

const FONT = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap'
const STEPS = ['Add videos', 'Your brand', 'Results']
const FIELDS = [
  ['description', 'What happens'],
  ['visual_hook', 'Visual hook'],
  ['audio_hook', 'Audio hook'],
  ['value', 'Value'],
  ['cta', 'Call to action'],
  ['purpose', 'Purpose'],
  ['medium', 'Format'],
  ['series', 'Series'],
]

function parseLink(raw) {
  const m = raw.match(/instagram\.com\/(reels?|p|tv)\/([\w-]+)/)
  if (!m) return null
  const kind = m[1].startsWith('reel') ? 'reel' : 'p'
  const url = `https://www.instagram.com/${kind}/${m[2]}/`
  return { id: m[2], url, embed: url + 'embed', status: 'ready' }
}

async function post(path, body) {
  const res = await fetch(API_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : `Request failed (${res.status})`)
  return data
}

function downloadCsv(videos) {
  const head = [
    'Reference',
    'Content Pillar',
    'Description',
    'Medium',
    'Series',
    'Purpose',
    'Visual Hook',
    'Audio Hook',
    'Value (Body)',
    'CTA (if present)',
    'Creator',
  ]
  const keys = ['description', 'medium', 'series', 'purpose', 'visual_hook', 'audio_hook', 'value', 'cta', 'creator']
  const rows = videos.filter((v) => v.row).map((v) => [v.url, v.pillar || '', ...keys.map((k) => v.row[k] || '')])
  const esc = (s) => `"${String(s).replace(/"/g, '""')}"`
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob(['﻿' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' }),
  )
  a.download = 'video-analysis.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

/**
 * Checks the analysis server. Free hosts sleep when idle (and restart on each deploy), answering with
 * errors or nothing for a minute or more while they wake, so keep retrying for up to 5 minutes.
 */
function useServer() {
  const [server, setServer] = useState({ state: 'checking', codeRequired: false })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let stopped = false
    let ctrl
    const start = Date.now()
    const slow = setTimeout(
      () => !stopped && setServer((s) => (s.state === 'checking' ? { ...s, state: 'waking' } : s)),
      3000,
    )
    ;(async () => {
      while (!stopped && Date.now() - start < 300000) {
        ctrl = new AbortController()
        const timer = setTimeout(() => ctrl.abort(), 20000)
        try {
          const r = await fetch(API_URL + '/health', { signal: ctrl.signal, cache: 'no-store' })
          if (r.ok) {
            const d = await r.json()
            if (!stopped) setServer({ state: 'online', codeRequired: d.code_required })
            return
          }
        } catch {
          // asleep or restarting: try again
        } finally {
          clearTimeout(timer)
        }
        if (!stopped) setServer((s) => ({ ...s, state: 'waking' }))
        await new Promise((r) => setTimeout(r, 4000))
      }
      if (!stopped) setServer({ state: 'offline', codeRequired: false })
    })()
    return () => {
      stopped = true
      clearTimeout(slow)
      ctrl?.abort()
    }
  }, [attempt])
  const retry = () => {
    setServer({ state: 'checking', codeRequired: false })
    setAttempt((a) => a + 1)
  }
  return [server, retry]
}

function Embed({ v }) {
  return (
    <div className="vt-embed">
      <iframe src={v.embed} title={`Instagram video ${v.id}`} loading="lazy" scrolling="no" />
    </div>
  )
}

/** Full breakdown of one video, opened from the results grid. */
function Detail({ v, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="vt-overlay" onClick={onClose}>
      <div className="vt-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <button className="vt-close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <Embed v={v} />
        <div>
          <div className="vt-tags">
            {v.pillar && <span className="vt-tag vt-dark">{v.pillar}</span>}
            {v.row?.creator && <span className="vt-muted">@{v.row.creator}</span>}
          </div>
          <dl>
            {FIELDS.map(([k, label]) => (
              <div key={k}>
                <dt>{label}</dt>
                <dd>{v.row?.[k] || '—'}</dd>
              </div>
            ))}
          </dl>
          <a href={v.url} target="_blank" rel="noreferrer" className="vt-muted">
            Open on Instagram ↗
          </a>
        </div>
      </div>
    </div>
  )
}

export default function VideoTool() {
  const [server, retryServer] = useServer()
  const [step, setStep] = useState(0)
  const [input, setInput] = useState('')
  const [note, setNote] = useState('')
  const [videos, setVideos] = useState([])
  const [brand, setBrand] = useState('')
  const [code, setCode] = useState('')
  const [running, setRunning] = useState('')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null) // { pillars, analysis }
  const [recs, setRecs] = useState(null)
  const [tab, setTab] = useState('pillars')
  const [filter, setFilter] = useState('')
  const [open, setOpen] = useState(null)

  useEffect(() => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONT })
    document.head.appendChild(link)
    return () => link.remove()
  }, [])

  const update = (id, patch) => setVideos((vs) => vs.map((v) => (v.id === id ? { ...v, ...patch } : v)))
  const analyzed = videos.filter((v) => v.row)
  const failed = videos.filter((v) => v.status === 'failed')

  function addLinks() {
    const have = new Set(videos.map((v) => v.id))
    const fresh = []
    let bad = 0
    for (const p of input
      .split(/\n|\s(?=https?:)/)
      .map((s) => s.trim())
      .filter(Boolean)) {
      const v = parseLink(p)
      if (!v) bad++
      else if (!have.has(v.id)) {
        have.add(v.id)
        fresh.push(v)
      }
    }
    setVideos((vs) => [...vs, ...fresh])
    setInput('')
    setNote(
      bad ? `Skipped ${bad} line${bad > 1 ? 's' : ''} that ${bad > 1 ? "weren't" : "wasn't"} an Instagram link.` : '',
    )
  }

  async function getRecs(rows, pillars) {
    setRunning('Writing ideas for your brand…')
    setRecs(await post('/recommend', { rows, pillars, brand, code }))
  }

  async function analyzeAll() {
    setError('')
    setStep(2)
    const queue = videos.filter((v) => v.status !== 'done')
    const rows = new Map(analyzed.map((v) => [v.id, v.row]))
    let n = 0
    setProgress(0)
    try {
      const worker = async () => {
        while (queue.length) {
          const v = queue.shift()
          update(v.id, { status: 'analyzing', error: '' })
          setRunning(`Analyzing your videos…`)
          try {
            const row = await post('/analyze', { url: v.url, code })
            rows.set(v.id, row)
            update(v.id, { status: 'done', row })
          } catch (e) {
            update(v.id, { status: 'failed', error: e.message })
            if (/code|limit/i.test(e.message)) throw e
          }
          setProgress(++n / (n + queue.length))
        }
      }
      await Promise.all([worker(), worker(), worker()]) // 3 at a time
      const done = videos.filter((v) => rows.has(v.id)).map((v) => ({ ...v, row: rows.get(v.id) }))
      if (done.length < 2) throw new Error('At least 2 videos need to work to find pillars. Go back and add more.')
      setRunning('Finding content pillars…')
      const res = await post('/pillars', { rows: done.map((v) => v.row), code })
      const pillarOf = Object.fromEntries(
        done.map((v, i) => [v.id, res.assign?.[i] ?? res.assign?.[String(i)] ?? 'Other']),
      )
      setVideos((vs) => vs.map((v) => (pillarOf[v.id] ? { ...v, pillar: pillarOf[v.id] } : v)))
      setResult({ pillars: res.pillars, analysis: res.analysis })
      setFilter('')
      setTab('pillars')
      if (brand.trim())
        await getRecs(
          done.map((v) => ({ ...v.row, pillar: pillarOf[v.id] })),
          res.pillars,
        )
    } catch (e) {
      setError(e.message)
    }
    setRunning('')
  }

  async function recsOnly() {
    setError('')
    try {
      await getRecs(
        analyzed.map((v) => ({ ...v.row, pillar: v.pillar })),
        result.pillars,
      )
    } catch (e) {
      setError(e.message)
    }
    setRunning('')
  }

  function startOver() {
    setVideos([])
    setResult(null)
    setRecs(null)
    setError('')
    setStep(0)
  }

  const shown = filter ? analyzed.filter((v) => v.pillar === filter) : analyzed
  const ready = server.state === 'online'

  return (
    <div className="vt">
      <header className="vt-head">
        <h1>Video analysis tool</h1>
        <p className="vt-muted">
          Find the content pillars in the Instagram videos you save for inspiration, and get ideas for your own brand.
        </p>
      </header>

      <ol className="vt-steps">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''}>
            <span>{i < step ? '✓' : i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {server.state !== 'online' && (
        <p className="vt-server">
          {server.state === 'checking' && 'Connecting…'}
          {server.state === 'waking' &&
            'Waking up the analysis server. This can take a minute or two. You can add videos meanwhile…'}
          {server.state === 'offline' && (
            <>
              The analysis server isn’t responding. You can still add videos.{' '}
              <button className="vt-link" onClick={retryServer}>
                Try again
              </button>
            </>
          )}
        </p>
      )}

      {step === 0 && (
        <section>
          <h2>Paste links to Instagram videos you saved</h2>
          <p className="vt-muted">
            On Instagram: open a video → Share → Copy link. Paste as many as you like, one per line.
          </p>
          <textarea
            rows={4}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && addLinks()}
            placeholder="https://www.instagram.com/reel/…"
          />
          <div className="vt-row">
            <button onClick={addLinks} disabled={!input.trim()}>
              Add
            </button>
            {note && <span className="vt-muted">{note}</span>}
          </div>

          {videos.length > 0 && (
            <>
              <div className="vt-grid vt-add">
                {videos.map((v) => (
                  <div key={v.id} className="vt-card">
                    <Embed v={v} />
                    <button
                      className="vt-remove"
                      onClick={() => setVideos((vs) => vs.filter((x) => x.id !== v.id))}
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <div className="vt-bar">
                <span>
                  {videos.length} video{videos.length > 1 ? 's' : ''} added
                  {videos.length < 2 && <span className="vt-muted"> · add at least 2</span>}
                </span>
                <button className="vt-primary" disabled={videos.length < 2} onClick={() => setStep(1)}>
                  Next
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {step === 1 && (
        <section className="vt-narrow">
          <h2>
            Describe your brand <span className="vt-muted">optional</span>
          </h2>
          <p className="vt-muted">
            We’ll suggest pillars and video ideas that fit you. Skip it to just see the analysis.
          </p>
          <textarea
            rows={5}
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            placeholder="Who you are, who you make content for, and your vibe. e.g. A college freestyle dance club in LA. Welcoming and playful. We post session highlights and event promos."
          />
          {server.codeRequired && (
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Access code" />
          )}
          <div className="vt-bar">
            <button className="vt-link" onClick={() => setStep(0)}>
              ← Back
            </button>
            <button className="vt-primary" disabled={!ready} onClick={analyzeAll}>
              Analyze {videos.filter((v) => v.status !== 'done').length || videos.length} videos
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section>
          {running && (
            <div className="vt-progress">
              <p>{running}</p>
              <div className="vt-meter">
                <span
                  style={{ width: `${Math.round((running.startsWith('Analyzing') ? progress * 0.85 : 0.92) * 100)}%` }}
                />
              </div>
              <p className="vt-muted">About 10 seconds per video. Keep this tab open.</p>
            </div>
          )}
          {error && (
            <p className="vt-error">
              {error}{' '}
              <button className="vt-link" onClick={() => setStep(0)}>
                Back to videos
              </button>
            </p>
          )}

          {result && !running && (
            <>
              <div className="vt-bar vt-top">
                <span>
                  {analyzed.length} videos · {result.pillars.length} pillars
                  {failed.length > 0 && <span className="vt-muted"> · {failed.length} couldn’t be analyzed</span>}
                </span>
                <span className="vt-row">
                  <button onClick={() => downloadCsv(videos)}>Download spreadsheet</button>
                  <button className="vt-link" onClick={() => setStep(0)}>
                    Add more
                  </button>
                  <button className="vt-link" onClick={startOver}>
                    Start over
                  </button>
                </span>
              </div>

              <div className="vt-tabs" role="tablist">
                {[
                  ['pillars', 'Pillars & videos'],
                  ['brand', 'Ideas for your brand'],
                  ['patterns', 'Patterns'],
                ].map(([k, label]) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={tab === k}
                    className={tab === k ? 'is-on' : ''}
                    onClick={() => setTab(k)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'pillars' && (
                <>
                  <div className="vt-pillars">
                    {result.pillars.map((p) => {
                      const count = analyzed.filter((v) => v.pillar === p.name).length
                      return (
                        <button
                          key={p.name}
                          className={`vt-pillar ${filter === p.name ? 'is-on' : ''}`}
                          onClick={() => setFilter(filter === p.name ? '' : p.name)}
                        >
                          <span className="vt-pct">{Math.round((100 * count) / Math.max(analyzed.length, 1))}%</span>
                          <strong>{p.name}</strong>
                          <span className="vt-small">{p.definition}</span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="vt-muted vt-hint">
                    {filter ? (
                      <>
                        Showing {shown.length} in {filter}.{' '}
                        <button className="vt-link" onClick={() => setFilter('')}>
                          Show all
                        </button>
                      </>
                    ) : (
                      'Click a pillar to filter. Click a video for its full breakdown.'
                    )}
                  </p>
                  <div className="vt-grid vt-results">
                    {shown.map((v) => (
                      <button key={v.id} className="vt-card vt-result" onClick={() => setOpen(v)}>
                        {v.row.thumb ? (
                          <img src={`data:image/jpeg;base64,${v.row.thumb}`} alt="" />
                        ) : (
                          <div className="vt-noimg" />
                        )}
                        <span className="vt-tag vt-dark">{v.pillar}</span>
                        <span className="vt-small vt-clamp">{v.row.description}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {tab === 'brand' &&
                (recs ? (
                  <>
                    <h3>Pillars for your brand</h3>
                    <div className="vt-pillars">
                      {recs.pillars?.map((p) => (
                        <div key={p.name} className="vt-pillar">
                          <strong>{p.name}</strong>
                          <span className="vt-small">{p.why}</span>
                        </div>
                      ))}
                    </div>
                    <h3>Video ideas</h3>
                    <div className="vt-ideas">
                      {recs.ideas?.map((idea, i) => (
                        <details key={i} className="vt-box">
                          <summary>
                            <span className="vt-tags">
                              <span className="vt-tag">{idea.pillar}</span>
                              <span className="vt-tag">{idea.format}</span>
                            </span>
                            <strong>{idea.title}</strong>
                          </summary>
                          <p>
                            <b>Hook:</b> {idea.hook}
                          </p>
                          <p className="vt-muted">{idea.why}</p>
                        </details>
                      ))}
                    </div>
                    <button className="vt-link" onClick={() => setRecs(null)}>
                      Edit your brand
                    </button>
                  </>
                ) : (
                  <div className="vt-narrow">
                    <p className="vt-muted">
                      Describe your brand to get pillars and video ideas based on these videos.
                    </p>
                    <textarea
                      rows={4}
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Who you are, who you make content for, and your vibe."
                    />
                    <button className="vt-primary" disabled={!brand.trim() || !!running} onClick={recsOnly}>
                      Get ideas
                    </button>
                  </div>
                ))}

              {tab === 'patterns' && (
                <div className="vt-patterns">
                  {Object.entries(result.analysis || {}).map(([q, a]) => (
                    <div key={q} className="vt-box">
                      <h3>{q}</h3>
                      <p>{String(a)}</p>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {open && <Detail v={open} onClose={() => setOpen(null)} />}
    </div>
  )
}
