// Motif: start with a reference video, see what makes it work, get scripts for your own brand.
// Unlisted: only reachable by direct link at /garden/video-analysis-tool. The analysis runs on the server in
// ./server (see README); this page only talks to it.
// Every pasted link becomes a project: breakdown job → (brand picked) → scripts job. Jobs run on the server, so
// the user can leave any screen, or close the tab, and pick the work up from Home.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './motif.css'
import { platformOf, pollJob, startBreakdown, startScripts, useServer } from './api'
import { BrandEditScreen, BrandPickScreen, BrandsScreen } from './brands'
import { recommend } from './data'
import { HomeScreen, titleOf, VideosScreen } from './home'
import {
  brandPayload,
  BreakdownLoading,
  BreakdownView,
  SavedScreen,
  ScriptsLoading,
  ScriptsTabs,
  ScriptView,
} from './screens'
import { BRAND, isBusy, NAV, readJson, useBrands, useProjects, useSaved, writeJson } from './storage'
import { Alert, Button, Header, Nav, Toast } from './ui'

const FONT = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap'
const HOME = { name: 'home' }
const errorOf = (e) => e?.message || 'Something went wrong. Try again.'
const POLL_MS = 1500
const SECTION = { brand: 'brands', item: 'saved', project: 'videos' }
const sectionOf = (r) => SECTION[r.name] || r.name

export default function VideoTool() {
  const [server, retryServer] = useServer()
  const saved = useSaved()
  const { projects, update, add, remove, restore } = useProjects()
  const brandsApi = useBrands()
  const { brands } = brandsApi

  // screens are a stack, so Back steps one screen back and Home clears it
  const [stack, setStack] = useState(() => readJson(sessionStorage, NAV, [HOME]))
  const [dir, setDir] = useState('forward')
  const route = stack[stack.length - 1]
  const [code, setCode] = useState('')
  const [draft, setDraft] = useState(() => readJson(localStorage, BRAND, {})) // a brand typed in but not saved
  const [toast, setToast] = useState(null)

  const say = useCallback((text, action) => setToast({ text, action, key: Date.now() }), [])
  const clearToast = useCallback(() => setToast(null), [])

  useEffect(() => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: FONT })
    document.head.appendChild(link)
    return () => link.remove()
  }, [])
  useEffect(() => void writeJson(sessionStorage, NAV, stack.slice(-12)), [stack])
  useEffect(() => void writeJson(localStorage, BRAND, draft), [draft])

  const show = (next, how = 'push') => {
    setDir(how === 'back' ? 'back' : 'forward')
    setStack((s) => (how === 'reset' ? [next] : how === 'replace' ? [...s.slice(0, -1), next] : [...s, next]))
    window.scrollTo({ top: 0, behavior: 'instant' }) // the new screen slides in, so no scroll animation
  }
  const back = () => {
    setDir('back')
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : [HOME]))
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const toSection = (k) => show(k === 'home' ? HOME : { name: k }, 'reset')

  /* ---------- jobs: start what's pending, poll what's running ---------- */

  const latest = useRef(projects)
  latest.current = projects
  const inflight = useRef(new Set())

  const finish = useCallback(
    (id, kind, result) =>
      update(id, (p) =>
        kind === 'bd'
          ? { bd: { status: 'done', result } }
          : {
              sc: {
                ...p.sc,
                status: 'done',
                jobId: null,
                data: { variations: result.variations.map((v) => ({ ...v, id: crypto.randomUUID() })) },
              },
              active: 0,
            },
      ),
    [update],
  )
  const fail = useCallback(
    (id, kind, e) => update(id, (p) => ({ [kind]: { ...p[kind], status: 'error', jobId: null, error: errorOf(e) } })),
    [update],
  )

  useEffect(() => {
    if (server.state !== 'online') return
    for (const p of projects)
      for (const kind of ['bd', 'sc']) {
        const job = p[kind]
        const key = p.id + kind
        if (job.status !== 'pending' || inflight.current.has(key)) continue
        inflight.current.add(key)
        const start = kind === 'bd' ? startBreakdown(p.url, code) : startScripts(p.bd.result, job.brand, code)
        start
          .then((r) =>
            r.result
              ? finish(p.id, kind, r.result)
              : update(p.id, (x) => ({
                  [kind]: { ...x[kind], status: 'running', jobId: r.job, stage: r.stage, startedAt: Date.now() },
                })),
          )
          .catch((e) => fail(p.id, kind, e))
          .finally(() => inflight.current.delete(key))
      }
  }, [projects, server.state, code, update, finish, fail])

  useEffect(() => {
    if (server.state !== 'online') return
    const tick = () => {
      for (const p of latest.current)
        for (const kind of ['bd', 'sc']) {
          const job = p[kind]
          const key = p.id + kind + ':poll'
          if (job.status !== 'running' || !job.jobId || inflight.current.has(key)) continue
          inflight.current.add(key)
          pollJob(job.jobId)
            .then((j) => {
              if (j.stage === 'done') finish(p.id, kind, j.result)
              else if (j.stage === 'error') fail(p.id, kind, new Error(j.error))
              else if (j.stage !== job.stage) update(p.id, (x) => ({ [kind]: { ...x[kind], stage: j.stage } }))
            })
            .catch((e) => {
              // the server restarted (or a day passed): run it again; a network blip just waits for the next tick
              if (e.expired) update(p.id, (x) => ({ [kind]: { ...x[kind], status: 'pending', jobId: null } }))
            })
            .finally(() => inflight.current.delete(key))
        }
    }
    tick()
    const t = setInterval(tick, POLL_MS)
    return () => clearInterval(t)
  }, [server.state, update, finish, fail])

  // tell people when something finishes while they're looking at something else
  const [ready, setReady] = useState([]) // finished this visit, not opened yet
  const before = useRef(null)
  const here = useRef(route)
  here.current = route
  useEffect(() => {
    const prev = before.current
    before.current = new Map(projects.map((p) => [p.id, [p.bd.status, p.sc.status]]))
    if (!prev) return
    for (const p of projects) {
      const was = prev.get(p.id)
      if (!was) continue
      const kind = was[0] !== p.bd.status ? 'bd' : was[1] !== p.sc.status ? 'sc' : null
      if (
        !kind ||
        !['done', 'error'].includes(p[kind].status) ||
        !['pending', 'running'].includes(was[kind === 'bd' ? 0 : 1])
      )
        continue
      const step = kind === 'bd' ? 'breakdown' : 'scripts'
      const r = here.current
      if (r.name === 'project' && r.id === p.id && r.step === step) continue // they're watching it
      setReady((ids) => [p.id, ...ids.filter((x) => x !== p.id)])
      const what = kind === 'bd' ? 'Breakdown' : 'Scripts'
      say(p[kind].status === 'done' ? `${what} ready: ${titleOf(p)}` : `${what} didn’t work: ${titleOf(p)}`, [
        'Open',
        () => openRef.current(p.id, step),
      ])
    }
  }, [projects, say])
  useEffect(() => {
    if (route.name === 'project') setReady((ids) => (ids.includes(route.id) ? ids.filter((x) => x !== route.id) : ids))
  }, [route])
  const openRef = useRef(null)
  openRef.current = (id, step) => {
    setReady((ids) => ids.filter((x) => x !== id))
    show({ name: 'project', id, step })
  }

  /* ---------- actions ---------- */

  function addLinks(urls) {
    const existing = new Map(projects.map((p) => [p.url, p]))
    const fresh = []
    const opened = []
    for (const url of urls) {
      const old = existing.get(url)
      if (old && old.bd.status !== 'error') opened.push(old)
      else {
        if (old) remove(old.id)
        const p = {
          id: crypto.randomUUID(),
          url,
          platform: platformOf(url)?.platform || 'Video',
          createdAt: Date.now(),
          bd: { status: 'pending', stage: 'queued', startedAt: Date.now() },
          sc: { status: 'idle' },
          active: 0,
        }
        fresh.push(p)
        opened.push(p)
      }
    }
    add(fresh)
    if (urls.length === 1) show({ name: 'project', id: opened[0].id, step: 'breakdown' })
    else {
      show({ name: 'videos' })
      say(`Breaking down ${urls.length} videos`)
    }
  }

  const openProject = (p) =>
    openRef.current(p.id, p.sc.status !== 'idle' && p.bd.status === 'done' ? 'scripts' : 'breakdown')

  function deleteProject(p) {
    remove(p.id)
    say('Deleted', ['Undo', () => restore(p)])
  }

  function writeFor(p, brand) {
    update(p.id, {
      sc: { status: 'pending', brand: brandPayload(brand), brandId: brand.id || null, startedAt: Date.now() },
      active: 0,
    })
    show({ name: 'project', id: p.id, step: 'scripts' }, 'replace')
  }

  const refOf = (r) => ({ title: r.title, url: r.url, platform: r.platform, creator: r.creator, thumb: r.thumb })
  function toggle(id, make) {
    if (saved.has(id)) {
      const old = saved.items.find((i) => i.id === id)
      saved.remove(id)
      say('Removed from Scripts', ['Undo', () => saved.restore(old)])
    } else if (saved.add(make())) say('Saved')
    else say('Your browser is out of room. Delete a saved item and try again.')
  }

  /* ---------- recommendations ---------- */

  // picks follow the brand used last (or saved last, if none has been used yet)
  const [picksFor, setPicksFor] = useState(null) // a brand chosen on Home; otherwise the one used last
  const lastBrand = useMemo(() => {
    const used = [...projects]
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
      .find((p) => brands.some((b) => b.id === p.sc.brandId))
    return brands.find((b) => b.id === used?.sc.brandId) || brands[0] || null
  }, [brands, projects])
  const homeBrand = brands.find((b) => b.id === picksFor) || lastBrand
  const suggestions = useMemo(
    () =>
      recommend({
        brand: homeBrand ? brandPayload(homeBrand) : null,
        history: projects.filter((p) => p.bd.result).map((p) => p.bd.result),
        exclude: new Set(projects.map((p) => p.url)),
      }),
    [homeBrand, projects],
  )

  /* ---------- screens ---------- */

  let screen
  const project = route.name === 'project' ? projects.find((p) => p.id === route.id) : null

  if (route.name === 'saved') {
    screen = (
      <SavedScreen
        items={saved.items}
        onCreate={() => toSection('home')}
        onOpen={(it) => show({ name: 'item', id: it.id })}
        onRemove={(it) => {
          saved.remove(it.id)
          say('Deleted', ['Undo', () => saved.restore(it)])
        }}
      />
    )
  } else if (route.name === 'item') {
    const item = saved.items.find((i) => i.id === route.id)
    screen = !item ? (
      <Gone onHome={() => toSection('saved')} what="saved item" />
    ) : item.type === 'breakdown' ? (
      <>
        <Header title="See what makes it work">Saved breakdown.</Header>
        <BreakdownView r={item.data} />
      </>
    ) : (
      <>
        <Header title="Saved script">
          For {item.brandName}, based on {item.ref.title}.
        </Header>
        <ScriptView
          v={item.data}
          onCopy={(t) => copy(t, say)}
          onEdit={(v) => saved.update(item.id, { data: v }) && say('Changes saved')}
          onReset={() => saved.update(item.id, { data: item.data.original })}
        />
      </>
    )
  } else if (route.name === 'videos') {
    screen = (
      <VideosScreen
        projects={projects}
        ready={ready}
        onOpen={openProject}
        onDelete={deleteProject}
        onStart={() => toSection('home')}
      />
    )
  } else if (route.name === 'brands') {
    screen = (
      <BrandsScreen
        brands={brands}
        onAdd={() => show({ name: 'brand', id: null })}
        onEdit={(b) => show({ name: 'brand', id: b.id })}
        onDelete={(b) => {
          brandsApi.remove(b.id)
          say(`Deleted ${b.name}`, ['Undo', () => brandsApi.restore(b)])
        }}
      />
    )
  } else if (route.name === 'brand') {
    const b = brands.find((x) => x.id === route.id)
    screen = (
      <BrandEditScreen
        brand={b}
        onCancel={back}
        onSave={(next) => {
          brandsApi.save(next)
          say(b ? 'Brand updated' : 'Brand saved')
          back()
        }}
      />
    )
  } else if (route.name === 'project' && !project) {
    screen = <Gone onHome={() => toSection('home')} what="video" />
  } else if (route.name === 'project' && route.step === 'brand') {
    screen = (
      <BrandPickScreen
        brands={brands}
        draft={draft}
        setDraft={setDraft}
        refTitle={project.bd.result?.title}
        onSaveBrand={(b) => {
          const savedBrand = brandsApi.save(b)
          setDraft({})
          say(`Saved ${savedBrand.name}. Find it under Brands.`)
          return savedBrand
        }}
        onUse={(b) => writeFor(project, b)}
      />
    )
  } else if (route.name === 'project' && route.step === 'scripts') {
    screen = (
      <ScriptsScreen
        p={project}
        update={update}
        saved={saved}
        toggle={toggle}
        refOf={refOf}
        say={say}
        onRewrite={() => update(project.id, (p) => ({ sc: { ...p.sc, status: 'pending', startedAt: Date.now() } }))}
        onPickBrand={() => show({ name: 'project', id: project.id, step: 'brand' })}
      />
    )
  } else if (route.name === 'project') {
    const { bd } = project
    const r = bd.result
    const bdId = r && `bd:${r.url}`
    screen = (
      <>
        <Header title="See what makes it work">Each part of the reference: what happens, and why it lands.</Header>
        {bd.status === 'done' ? (
          <BreakdownView
            r={r}
            saved={saved.has(bdId)}
            onSave={() => toggle(bdId, () => ({ id: bdId, type: 'breakdown', ref: refOf(r), data: r }))}
            footer={
              <div className="m-footer-cta m-sticky-cta">
                {project.sc.status === 'idle' ? (
                  <Button
                    icon="arrowRight"
                    className="m-btn-wide"
                    onClick={() => show({ name: 'project', id: project.id, step: 'brand' })}
                  >
                    Create scripts for my brand
                  </Button>
                ) : (
                  <Button
                    icon="arrowRight"
                    className="m-btn-wide"
                    onClick={() => show({ name: 'project', id: project.id, step: 'scripts' })}
                  >
                    {isBusy(project.sc) ? 'See script progress' : 'See scripts'}
                  </Button>
                )}
              </div>
            }
          />
        ) : bd.status === 'error' ? (
          <Alert
            actions={
              <>
                <Button
                  onClick={() =>
                    update(project.id, { bd: { status: 'pending', stage: 'queued', startedAt: Date.now() } })
                  }
                >
                  Try again
                </Button>
                <Button variant="outline" onClick={() => toSection('home')}>
                  Use another link
                </Button>
              </>
            }
          >
            {bd.error}
          </Alert>
        ) : (
          <BreakdownLoading stage={server.state !== 'online' ? 'waking' : bd.stage} startedAt={bd.startedAt} />
        )}
      </>
    )
  } else {
    screen = (
      <HomeScreen
        server={server}
        retryServer={retryServer}
        code={code}
        setCode={setCode}
        onSubmit={addLinks}
        suggestions={suggestions}
        brandName={homeBrand?.name}
        brands={brands}
        brandId={homeBrand?.id}
        onBrand={setPicksFor}
      />
    )
  }

  // once a video has scripts, one switch moves between its breakdown and its scripts
  if (
    route.name === 'project' &&
    project &&
    project.bd.status === 'done' &&
    project.sc.status !== 'idle' &&
    route.step !== 'brand'
  ) {
    const to = (step) => step !== route.step && show({ name: 'project', id: project.id, step }, 'replace')
    screen = (
      <>
        <div className="m-switch" role="group" aria-label="Show">
          {[
            ['breakdown', 'Breakdown'],
            ['scripts', 'Scripts'],
          ].map(([step, label]) => (
            <button
              key={step}
              type="button"
              className={route.step === step ? 'is-on' : ''}
              aria-pressed={route.step === step}
              onClick={() => to(step)}
            >
              {label}
            </button>
          ))}
        </div>
        {screen}
      </>
    )
  }

  const key = route.name + (route.id || '') + (route.step || '')

  return (
    <div className="motif">
      <div className="m-shell">
        <Nav
          onBack={stack.length > 1 ? back : null}
          onHome={() => toSection('home')}
          section={sectionOf(route)}
          onSection={toSection}
          savedCount={saved.items.length}
          videos={{
            busy: projects.filter((p) => isBusy(p.bd) || isBusy(p.sc)).length,
            ready: ready.length,
          }}
        />
        <main className={`m-screen m-dir-${dir}`} key={key}>
          {screen}
        </main>
      </div>
      <Toast toast={toast} onDone={clearToast} />
    </div>
  )
}

function ScriptsScreen({ p, update, saved, toggle, refOf, say, onRewrite, onPickBrand }) {
  const { sc, bd } = p
  const v = sc.data?.variations?.[p.active]
  const brandName = sc.brand?.name || 'your brand'
  const setActive = (i) => update(p.id, { active: i })
  const editVariation = (next) =>
    update(p.id, (x) => ({
      sc: { ...x.sc, data: { variations: x.sc.data.variations.map((y) => (y.id === next.id ? next : y)) } },
    }))
  const scId = (v) => `sc:${v.id}`
  return (
    <>
      <Header title={`Scripts for ${brandName}`}>
        Three ways to remake {bd.result?.title ? `“${bd.result.title}”` : 'the reference'}. Edit any of them, and save
        the ones you like.
      </Header>
      {sc.status === 'done' && v ? (
        <>
          <ScriptsTabs variations={sc.data.variations} active={p.active} setActive={setActive} />
          <div id="m-tabpanel" role="tabpanel" aria-labelledby={`m-tab-${p.active}`} key={p.active} className="m-fade">
            <ScriptView
              v={v}
              saved={saved.has(scId(v))}
              onSave={() =>
                toggle(scId(v), () => ({
                  id: scId(v),
                  type: 'script',
                  ref: refOf(bd.result),
                  brandName,
                  data: v,
                }))
              }
              onCopy={(t) => copy(t, say)}
              onEdit={(next) => {
                editVariation(next)
                if (saved.has(scId(v))) saved.update(scId(v), { data: next })
                say('Changes saved')
              }}
              onReset={() => {
                editVariation(v.original)
                if (saved.has(scId(v))) saved.update(scId(v), { data: v.original })
              }}
            />
          </div>
          <div className="m-footer-cta">
            <Button variant="outline" iconLeft="refresh" onClick={onRewrite}>
              Write 3 new ones
            </Button>
            <Button variant="ghost" onClick={onPickBrand}>
              Use a different brand
            </Button>
          </div>
        </>
      ) : sc.status === 'error' ? (
        <Alert
          actions={
            <>
              <Button onClick={onRewrite}>Try again</Button>
              <Button variant="outline" onClick={onPickBrand}>
                Use a different brand
              </Button>
            </>
          }
        >
          {sc.error}
        </Alert>
      ) : (
        <ScriptsLoading brandName={brandName} startedAt={sc.startedAt} />
      )}
    </>
  )
}

function Gone({ onHome, what }) {
  return (
    <div className="m-card m-empty">
      <h2 className="m-card-title">That {what} is gone</h2>
      <p className="m-body m-muted">It was deleted, or this device ran out of room.</p>
      <Button onClick={onHome}>Back to home</Button>
    </div>
  )
}

async function copy(text, say) {
  try {
    await navigator.clipboard.writeText(text)
    say('Copied to clipboard')
  } catch {
    say("Couldn't copy. Select the text and copy it instead.")
  }
}
