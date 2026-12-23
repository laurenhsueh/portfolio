// Elephant: a to-do app that breaks big tasks into small steps and shows where to start. Built from Lauren's "Final Mockup v2"
// Figma page. Lives in the Garden at #/garden/elephant: a phone frame on wide screens, full screen
// on phones. Nothing is saved: leaving or reloading starts the experience over.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './elephant.css'
import { StoreProvider, useStoreReducer } from './store'
import { AppCtx, Toast } from './ui'
import { Account, ChooseName, Intro, OnboardingStage, POSE, Splash } from './screens/Onboarding'
import Home from './screens/Home'
import Celebrate from './screens/Celebrate'
import Create from './screens/Create'
import Archive from './screens/Archive'
import Groups, { Group } from './screens/Groups'
import { simulate } from './groups'
import { sampleTasks } from './model'
import Profile from './screens/Profile'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Space+Grotesk:wght@700&display=swap'

/**
 * While the app is open on a phone, the page behind it must stay still: no rubber-band scroll or
 * pull-to-refresh, and no pinch-zoomed layout. Restored when you leave for the rest of the site.
 */
function useAppShell() {
  useEffect(() => {
    // same breakpoint as the full-screen layout in elephant.css
    if (!matchMedia('(max-width: 600px), (max-height: 640px)').matches) return
    const html = document.documentElement
    const meta = document.querySelector('meta[name="viewport"]')
    const prev = {
      meta: meta?.getAttribute('content'),
      overflow: html.style.overflow,
      osb: html.style.overscrollBehavior,
    }
    meta?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover')
    html.style.overflow = 'hidden'
    html.style.overscrollBehavior = 'none'
    return () => {
      if (meta && prev.meta) meta.setAttribute('content', prev.meta)
      html.style.overflow = prev.overflow
      html.style.overscrollBehavior = prev.osb
    }
  }, [])
}

function useFonts() {
  useEffect(() => {
    if (document.querySelector(`link[href="${FONTS}"]`)) return
    const l = document.createElement('link')
    l.rel = 'stylesheet'
    l.href = FONTS
    document.head.appendChild(l)
  }, [])
}

const ONBOARDING = ['intro', 'account', 'login', 'name']

const SCREENS = {
  intro: Intro,
  account: Account,
  login: (p) => <Account {...p} login />,
  name: ChooseName,
  home: Home,
  eaten: Celebrate,
  create: Create,
  archive: Archive,
  groups: Groups,
  newGroup: (p) => <Create {...p} group />,
  group: Group,
  profile: Profile,
}

export default function ElephantApp() {
  useFonts()
  useAppShell()
  const [state, dispatch] = useStoreReducer()
  const stateRef = useRef(state)
  stateRef.current = state
  const [stack, setStack] = useState([{ name: 'splash', key: 0 }])
  const [toastMsg, setToastMsg] = useState(null)
  const stackRef = useRef(stack)
  stackRef.current = stack
  const root = useRef(null)
  const keyRef = useRef(1)

  const nav = useMemo(() => {
    const entry = (name, params) => ({ name, params, key: keyRef.current++ })
    return {
      push: (name, params) => setStack((s) => [...s, entry(name, params)]),
      replace: (name, params) => setStack((s) => [...s.slice(0, -1), entry(name, params)]),
      pop: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [entry('home')])),
      reset: (name, params) => setStack([entry(name, params)]),
      // change the current screen's params without remounting it (e.g. a one-time "open")
      patchTop: (patch) =>
        setStack((s) => s.map((e, i) => (i === s.length - 1 ? { ...e, params: { ...e.params, ...patch } } : e))),
    }
  }, [])

  const toastTimer = useRef(null)
  const toast = useCallback((text, undo) => {
    clearTimeout(toastTimer.current)
    setToastMsg({ text, undo, id: Date.now() })
    toastTimer.current = setTimeout(() => setToastMsg(null), undo ? 5000 : 3000)
  }, [])
  const snapshot = useCallback(() => stateRef.current, [])

  const afterSplash = useCallback(() => {
    // embedded in the case study (/garden/elephant?try): skip sign-up, start on a home page in use
    if (location.search === '?try' && !stateRef.current.user) {
      dispatch({ type: 'replace', state: { ...stateRef.current, elephants: sampleTasks() } })
      dispatch({ type: 'signUp', name: 'You' })
      return nav.reset('home')
    }
    nav.reset(stateRef.current.user ? 'home' : 'intro')
  }, [nav, dispatch])

  // friends joining your groups while the app is open
  const seen = useRef(null)
  useEffect(() => {
    const check = () => {
      const now = Date.now()
      const joined = new Set()
      stateRef.current.groups.forEach((g) => g.members.forEach((m) => now >= m.joinAt && joined.add(`${g.id}:${m.id}`)))
      if (seen.current) {
        for (const k of joined) {
          if (!seen.current.has(k)) {
            const [gid, mid] = k.split(':')
            const g = stateRef.current.groups.find((x) => x.id === gid)
            const m = g?.members.find((x) => x.id === mid)
            if (g && m && m.joinAt > now - 5000) toast(`${m.name} joined ${g.name}`)
          }
        }
      }
      seen.current = joined
      // friends claim and finish steps; say so when you're looking at that group
      const top = stackRef.current[stackRef.current.length - 1]
      for (const g of stateRef.current.groups) {
        const res = simulate(g, now)
        if (!res) continue
        dispatch({ type: 'setGroup', group: res.group })
        if (res.events.length && top?.name === 'group' && top.params?.id === g.id) toast(res.events[0])
      }
    }
    check()
    const t = setInterval(check, 2000)
    return () => clearInterval(t)
  }, [toast, dispatch])

  const top = stack[stack.length - 1]
  const Screen = SCREENS[top.name]
  const onboarding = ONBOARDING.includes(top.name)
  const ctx = { state, dispatch, nav, toast, snapshot, root, toastOpen: Boolean(toastMsg) }

  // a signed-out visitor can only be on the onboarding screens
  const guarded = !state.user && !['splash', ...ONBOARDING].includes(top.name)
  useEffect(() => {
    if (guarded) nav.reset('intro')
  }, [guarded, nav])

  return (
    <StoreProvider value={[state, dispatch]}>
      <AppCtx.Provider value={ctx}>
        <div className="el-page">
          <a className="el-backlink" href="/garden">
            ← Garden
          </a>
          <div className="el-phone" ref={root}>
            {top.name === 'splash' ? (
              <Splash key={top.key} onDone={afterSplash} />
            ) : (
              Screen &&
              !guarded && (
                <div className={`el-route ${onboarding ? 'is-onb' : ''}`} key={onboarding ? 'onboarding' : top.key}>
                  {onboarding ? (
                    // one screen for all of onboarding, so the illustration stays put and only
                    // the words and buttons under it change
                    <div className="el-screen el-pad el-onb">
                      <OnboardingStage pose={POSE[top.name]} onBack={top.name === 'intro' ? null : nav.pop} />
                      <div className="el-onb-body" key={top.key}>
                        <Screen params={top.params || {}} />
                      </div>
                    </div>
                  ) : (
                    <Screen params={top.params || {}} />
                  )}
                </div>
              )
            )}
            <Toast
              toast={toastMsg}
              onUndo={() => {
                dispatch({ type: 'replace', state: toastMsg.undo })
                setToastMsg(null)
              }}
            />
          </div>
        </div>
      </AppCtx.Provider>
    </StoreProvider>
  )
}
