// Elephant: a to-do app that breaks big tasks into bites. Built from Lauren's "Final Mockup v2"
// Figma page. Lives in the Garden at #/garden/elephant: a phone frame on wide screens, full screen
// on phones. Nothing is saved: leaving or reloading starts the experience over.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './elephant.css'
import { StoreProvider, useStoreReducer } from './store'
import { AppCtx, Toast } from './ui'
import { Account, ChooseName, Intro, OnboardingStage, POSE, SLIDES, Splash } from './screens/Onboarding'
import Home from './screens/Home'
import Celebrate from './screens/Celebrate'
import Create from './screens/Create'
import Archive from './screens/Archive'
import Groups, { Group, NewGroup, Recap } from './screens/Groups'
import Profile from './screens/Profile'

const FONTS =
  'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Space+Grotesk:wght@700&display=swap'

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
  newGroup: NewGroup,
  group: Group,
  recap: Recap,
  profile: Profile,
}

export default function ElephantApp() {
  useFonts()
  const [state, dispatch] = useStoreReducer()
  const stateRef = useRef(state)
  stateRef.current = state
  const [stack, setStack] = useState([{ name: 'splash', key: 0 }])
  const [toastMsg, setToastMsg] = useState(null)
  const root = useRef(null)
  const keyRef = useRef(1)

  const nav = useMemo(() => {
    const entry = (name, params) => ({ name, params, key: keyRef.current++ })
    return {
      push: (name, params) => setStack((s) => [...s, entry(name, params)]),
      replace: (name, params) => setStack((s) => [...s.slice(0, -1), entry(name, params)]),
      pop: () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : [entry('home')])),
      reset: (name, params) => setStack([entry(name, params)]),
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
    nav.reset(stateRef.current.user ? 'home' : 'intro')
  }, [nav])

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
    }
    check()
    const t = setInterval(check, 2000)
    return () => clearInterval(t)
  }, [toast])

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
          <a className="el-backlink" href="#/garden">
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
                      <OnboardingStage
                        pose={top.name === 'intro' ? SLIDES[top.params?.slide || 0].pose : POSE[top.name]}
                        onBack={top.name === 'intro' && !top.params?.slide ? null : nav.pop}
                      />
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
