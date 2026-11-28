// All app state in one reducer, kept in memory only: it lasts while you're in the Elephant
// project and starts over when you leave or reload, so every visit is a fresh experience.
import { createContext, useContext, useEffect, useReducer } from 'react'
import { isFinished, onboardingElephant, uid, AVATAR_COLORS } from './model'
import { scheduleJoins } from './groups'
import { clearAudio } from './media'

// keys an earlier version saved to the browser; removed on load
const LEGACY_KEYS = ['lh-elephant-v1', 'lh-elephant-draft', 'lh-elephant-route']

export const initialState = {
  v: 1,
  user: null, // { name, username, color }
  tour: null, // 1..5 while the onboarding tour runs
  tourDone: false,
  elephants: [],
  groups: [],
  eaten: [], // { at, biteId } for every bite you've eaten: group boards count these
}

const mapE = (state, id, fn) => ({ ...state, elephants: state.elephants.map((e) => (e.id === id ? fn(e) : e)) })
const mapG = (state, id, fn) => ({ ...state, groups: state.groups.map((g) => (g.id === id ? fn(g) : g)) })

function reducer(state, a) {
  switch (a.type) {
    case 'replace': // undo: put back a snapshot
      return a.state
    case 'reset':
      return initialState
    case 'signUp':
      return {
        ...state,
        user: { name: a.name, username: a.username || '', color: AVATAR_COLORS[0] },
        elephants: state.elephants.length ? state.elephants : [onboardingElephant()],
        tour: state.tourDone ? null : 1,
      }
    case 'setName':
      return { ...state, user: { ...state.user, name: a.name } }
    case 'tour':
      return { ...state, tour: a.step, tourDone: a.step == null ? true : state.tourDone }
    case 'pinHint': // after your first own elephant: show how to pin it (once)
      return { ...state, tour: 5, pinHint: a.id, pinHinted: true }
    case 'replayTour': {
      const has = state.elephants.some((e) => e.name === 'Onboarding' && !e.archived)
      return {
        ...state,
        tourDone: false,
        tour: 1,
        elephants: has ? state.elephants : [onboardingElephant(), ...state.elephants],
      }
    }
    case 'addElephant':
      return { ...state, elephants: [...state.elephants, a.elephant] }
    case 'updateElephant':
      return mapE(state, a.id, (e) => ({ ...e, ...a.patch }))
    case 'pin':
      return mapE(state, a.id, (e) => ({ ...e, pinned: a.pinned }))
    case 'toggleBite': {
      let eaten = state.eaten
      const next = mapE(state, a.id, (e) => {
        const bites = e.bites.map((b) => {
          if (b.id !== a.biteId) return b
          const done = !b.done
          eaten = done ? [...eaten, { at: Date.now(), biteId: b.id }] : eaten.filter((x) => x.biteId !== b.id)
          return { ...b, done, doneAt: done ? Date.now() : null }
        })
        const n = { ...e, bites }
        return { ...n, finishedAt: isFinished(n) ? e.finishedAt || Date.now() : null }
      })
      return { ...next, eaten }
    }
    case 'addBite':
      // a new bite on a finished elephant puts it back on the go, with no due date until you set one
      return mapE(state, a.id, (e) => ({
        ...e,
        bites: [...e.bites, { id: uid(), text: a.text, done: false, doneAt: null }],
        ...(e.finishedAt ? { finishedAt: null, due: null, archived: null, archivedAt: null } : {}),
      }))
    case 'setDue':
      return mapE(state, a.id, (e) => ({ ...e, due: a.due }))
    case 'moveBite': // swap two bites' places
      return mapE(state, a.id, (e) => {
        const bites = [...e.bites]
        const i = bites.findIndex((b) => b.id === a.biteId)
        const j = bites.findIndex((b) => b.id === a.toId)
        if (i < 0 || j < 0) return e
        ;[bites[i], bites[j]] = [bites[j], bites[i]]
        return { ...e, bites }
      })
    case 'removeBite':
      return mapE(state, a.id, (e) => ({ ...e, bites: e.bites.filter((b) => b.id !== a.biteId) }))
    case 'archive':
      return mapE(state, a.id, (e) => ({
        ...e,
        pinned: false,
        archived: e.finishedAt ? 'finished' : 'removed',
        archivedAt: Date.now(),
      }))
    case 'restore':
      return mapE(state, a.id, (e) => ({ ...e, archived: null, archivedAt: null }))
    case 'deleteForever':
      return { ...state, elephants: state.elephants.filter((e) => e.id !== a.id) }

    case 'addGroup':
      return { ...state, groups: [...state.groups, a.group] }
    case 'invite': // shared the link: friends trickle in
      return mapG(state, a.id, (g) =>
        g.invited ? g : { ...g, invited: true, members: [...g.members, ...scheduleJoins(g)] },
      )
    case 'nudge':
      return mapG(state, a.id, (g) => ({
        ...g,
        nudges: [...g.nudges, { to: a.memberId, text: a.text, at: Date.now() }],
        // a nudge works: they eat a bite
        members: g.members.map((m) => (m.id === a.memberId ? { ...m, bonus: (m.bonus || 0) + 1 } : m)),
      }))
    case 'nextWeek':
      return mapG(state, a.id, (g) => ({
        ...g,
        goal: a.goal,
        weekStart: Date.now(),
        nudges: [],
        members: g.members.map((m) => ({ ...m, bonus: 0, joinAt: Math.min(m.joinAt, Date.now()) })),
      }))
    case 'updateGroup':
      return mapG(state, a.id, (g) => ({ ...g, ...a.patch }))
    case 'setGoal':
      return mapG(state, a.id, (g) => ({ ...g, goal: a.goal }))
    case 'leaveGroup':
      return { ...state, groups: state.groups.filter((g) => g.id !== a.id) }
    default:
      return state
  }
}

const Ctx = createContext(null)
export const StoreProvider = Ctx.Provider

export function useStoreReducer() {
  const [state, dispatch] = useReducer(reducer, initialState)
  // nothing is kept between visits: clear anything an older version saved, and the voice notes
  // when you leave
  useEffect(() => {
    try {
      LEGACY_KEYS.forEach((k) => localStorage.removeItem(k))
      indexedDB.deleteDatabase('lh-elephant-audio')
    } catch {
      /* storage blocked: nothing to clear */
    }
    return clearAudio
  }, [])
  return [state, dispatch]
}

export function resetEverything(dispatch) {
  clearAudio()
  dispatch({ type: 'reset' })
}

export const useStore = () => useContext(Ctx)
