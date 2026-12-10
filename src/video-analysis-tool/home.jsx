// Home: paste one or more reference links, or pick a starting point. Also the Your videos page.
import { useState } from 'react'
import { parseLinks, STAGES, thumbUrl } from './api'
import { SUGGESTIONS } from './data'
import { isBusy } from './storage'
import { Alert, Button, Field, Header, Icon, Preview, Shelf, TextInput } from './ui'

const MAX_LINKS = 10

export function HomeScreen({
  server,
  retryServer,
  code,
  setCode,
  onSubmit,
  suggestions,
  brandName,
  brands,
  brandId,
  onBrand,
}) {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [codeError, setCodeError] = useState('')
  const { links } = parseLinks(value)

  function submit(text) {
    const { links, bad } = parseLinks(text)
    let msg = ''
    if (!links.length) msg = 'Paste a link to a YouTube, Instagram or TikTok video.'
    else if (bad.length)
      msg = `${bad.length === 1 ? 'This isn’t' : 'These aren’t'} a YouTube, Instagram or TikTok link: ${bad
        .slice(0, 3)
        .join(', ')}${bad.length > 3 ? '…' : ''}`
    else if (links.length > MAX_LINKS) msg = `Add up to ${MAX_LINKS} links at a time.`
    setError(msg)
    const needCode = server.codeRequired && !code.trim()
    setCodeError(needCode ? 'Enter the access code.' : '')
    if (!msg && !needCode) onSubmit(links.map((l) => l.url))
  }

  const pick = (url) => {
    setValue(url)
    submit(url)
  }

  return (
    <>
      <header className="m-header m-hero">
        <h1 tabIndex={-1}>Start with a reference, we’ll make it work</h1>
        <p className="m-subtitle">
          Paste a video you wish you’d made. Motif breaks down why it works and rewrites it for your brand.
        </p>
      </header>

      <ServerNotice server={server} retry={retryServer} />

      <form
        className="m-card m-reveal"
        style={{ '--i': 0 }}
        onSubmit={(e) => {
          e.preventDefault()
          submit(value)
        }}
        noValidate
      >
        <h2 className="m-card-title">Reference videos</h2>
        <Field
          error={error}
          helper={
            links.length > 1
              ? `${links.length} videos. Each gets its own breakdown.`
              : 'YouTube, Instagram or TikTok. Add several with new lines, commas or spaces.'
          }
        >
          {(a) => (
            <div className="m-input m-textarea m-links has-icon">
              <Icon name="link" />
              <textarea
                {...a}
                rows={1}
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="Paste one or more video links"
                aria-label="Reference video links"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value)
                  if (error) setError('')
                }}
                onKeyDown={(e) => {
                  // Enter continues; Shift+Enter adds a line for another link
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    submit(value)
                  }
                }}
              />
            </div>
          )}
        </Field>
        {server.codeRequired && (
          <Field label="Access code" helper="Ask Lauren for the code." error={codeError}>
            {(a) => (
              <TextInput
                {...a}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value)
                  if (codeError) setCodeError('')
                }}
                autoComplete="off"
              />
            )}
          </Field>
        )}
        <div className="m-actions m-sticky-cta">
          <Button type="submit" icon="arrowRight" disabled={server.state === 'offline'}>
            {links.length > 1 ? `Continue with ${links.length} videos` : 'Continue'}
          </Button>
        </div>
      </form>

      <section className="m-card m-shelf-section m-reveal" style={{ '--i': 2 }} aria-labelledby="m-start">
        <Shelf
          label="Suggested videos"
          head={
            <div className="m-card-head">
              <h2 className="m-card-title" id="m-start">
                Need a starting point?
              </h2>
              {brands.length > 1 ? (
                <label className="m-picks-for">
                  <span className="m-body m-muted">Popular videos picked for</span>
                  <span className="m-input m-select m-select-inline">
                    <select value={brandId} onChange={(e) => onBrand(e.target.value)}>
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevron" size={16} />
                  </span>
                </label>
              ) : (
                <p className="m-body m-muted">
                  {brandName
                    ? `Popular videos picked for ${brandName}.`
                    : 'The most-watched shorts and reels from well-known brands. Add a brand to get picks for it.'}
                </p>
              )}
            </div>
          }
        >
          {suggestions.map((s) => (
            <li key={s.id}>
              <button type="button" className="m-suggestion" onClick={() => pick(s.url)}>
                <Preview
                  src={s.thumb || thumbUrl(s.url)}
                  fallback={s.fallback}
                  label={s.org.split(' ×')[0]}
                  platform={s.platform}
                />
                <span className="m-suggestion-org">{s.org}</span>
                <span className="m-suggestion-title">{s.title}</span>
                <span className="m-suggestion-meta">
                  {s.views} views{s.why ? ` · ${s.why}` : ` · ${s.industry}`}
                </span>
              </button>
            </li>
          ))}
        </Shelf>
        <Button
          variant="ghost"
          iconLeft="dice"
          className="m-surprise"
          onClick={() => pick(suggestions[Math.floor(Math.random() * suggestions.length)].url)}
        >
          Surprise me
        </Button>
      </section>
    </>
  )
}

/** Roughly how far along a project is, 0–1, from the server's stage (breakdown) or time (scripts). */
export function progressOf(p) {
  if (isBusy(p.bd)) {
    const i = STAGES.findIndex(([k]) => k === p.bd.stage)
    return 0.06 + (Math.max(i, 0) / STAGES.length) * 0.85
  }
  return isBusy(p.sc) ? null : 1 // the server can't say how far along scripts are: show motion, not a number
}

/** Every video you've pasted, newest first, in a grid that reads fine with one or with thirty. */
export function VideosScreen({ projects, ready, onOpen, onDelete, onStart }) {
  return (
    <>
      <Header title="Your videos">Breakdowns and scripts keep going if you leave. Come back any time.</Header>
      {projects.length ? (
        <ul className="m-video-grid">
          {projects.map((p) => (
            <ProjectCard key={p.id} p={p} fresh={ready.includes(p.id)} onOpen={onOpen} onDelete={onDelete} />
          ))}
        </ul>
      ) : (
        <div className="m-card m-empty">
          <Icon name="play" size={32} />
          <h2 className="m-card-title">No videos yet</h2>
          <p className="m-body m-muted">Paste a link to a video you like, and it shows up here.</p>
          <Button icon="arrowRight" onClick={onStart}>
            Paste a link
          </Button>
        </div>
      )}
    </>
  )
}

function ProjectCard({ p, fresh, onOpen, onDelete }) {
  const st = statusOf(p)
  const busy = st.tone === 'busy'
  return (
    <li className="m-project">
      <button type="button" className="m-suggestion" onClick={() => onOpen(p)}>
        <span className="m-project-media">
          <Preview
            src={p.bd.result?.thumb ? `data:image/jpeg;base64,${p.bd.result.thumb}` : thumbUrl(p.url)}
            label={p.platform}
            platform={p.platform}
          />
          {busy && <ProgressBar value={progressOf(p)} />}
        </span>
        <span className="m-suggestion-title">{titleOf(p)}</span>
        <span className={`m-status is-${st.tone}`}>
          {(busy || fresh) && <span className="m-dot" />}
          {st.short}
          {fresh && <span className="m-sr">, new</span>}
        </span>
      </button>
      <button type="button" className="m-card-x" aria-label={`Delete ${titleOf(p)}`} onClick={() => onDelete(p)}>
        <Icon name="trash" size={16} />
      </button>
    </li>
  )
}

export function ProgressBar({ value }) {
  return (
    <span className={`m-progressbar ${value == null ? 'is-indeterminate' : ''}`} aria-hidden="true">
      <span style={value == null ? undefined : { transform: `scaleX(${value})` }} />
    </span>
  )
}

/** Where a project stands: a short label for cards and a longer one for the activity panel. */
export function statusOf(p) {
  const { bd, sc } = p
  if (bd.status === 'error') return { short: 'Couldn’t break it down', text: bd.error, tone: 'error' }
  if (isBusy(bd)) {
    const stage = STAGES.find(([k]) => k === bd.stage)?.[1]
    return { short: 'Breaking down', text: stage || 'Starting up', tone: 'busy' }
  }
  if (sc.status === 'error') return { short: 'Couldn’t write scripts', text: sc.error, tone: 'error' }
  if (isBusy(sc))
    return { short: 'Writing scripts', text: `Writing scripts for ${sc.brand?.name || 'your brand'}`, tone: 'busy' }
  if (sc.status === 'done')
    return { short: `${sc.data.variations.length} scripts ready`, text: `Scripts for ${sc.brand?.name}`, tone: 'done' }
  return { short: 'Breakdown ready', text: 'Ready to write scripts', tone: 'done' }
}

export function titleOf(p) {
  return p.bd.result?.title || SUGGESTIONS.find((s) => s.url === p.url)?.title || `${p.platform} video`
}

function ServerNotice({ server, retry }) {
  if (server.state === 'waking')
    return (
      <p className="m-notice" role="status">
        <span className="m-dot" /> Waking up the server. The first visit can take up to a minute.
      </p>
    )
  if (server.state === 'offline')
    return (
      <Alert
        actions={
          <Button variant="outline" onClick={retry}>
            Try again
          </Button>
        }
      >
        The server isn’t responding right now.
      </Alert>
    )
  return null
}
