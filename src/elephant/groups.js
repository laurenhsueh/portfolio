// Groups: one big task shared with friends. Each step shows who's on it; anyone can claim an open
// step ("I'll take it") and check off their own. There is no server, so friends are simulated:
// after you share the invite link they join one by one, then claim open steps and finish them
// over the next few minutes.
import { AVATAR_COLORS, uid } from './model'

const FRIEND_NAMES = ['Timmy', 'Rachel', 'John', 'Sally', 'Priya', 'Marcus', 'Jun', 'Ava']

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'group'

export const inviteLink = (g) => `laurenhsueh.com/elephant/g/${slug(g.name)}`

const rand = (a, b) => a + Math.random() * (b - a)

function friend(name, i, joinAt) {
  return {
    id: uid(),
    name,
    color: AVATAR_COLORS[(i % (AVATAR_COLORS.length - 1)) + 1], // [0] is yours
    joinAt,
    nextAt: joinAt + rand(5e3, 10e3), // when they next do something
  }
}

export const step = (text, owner = null, done = false) => ({
  id: uid(),
  text,
  owner, // null (open) | 'you' | a member id
  done,
  doneAt: done ? Date.now() : null,
})

export function newGroup({ name, color, style, due = null, details = null, steps = [] }) {
  return {
    id: uid(),
    name,
    color,
    style,
    due,
    details,
    steps: steps.map((t) => step(t)),
    members: [],
    invited: false,
    createdAt: Date.now(),
  }
}

/** friends who'll join after you share: the first one quickly so the group comes alive */
export function scheduleJoins(group, now = Date.now()) {
  const delays = [4e3, 14e3, 30e3]
  const taken = new Set(group.members.map((m) => m.name))
  const names = FRIEND_NAMES.filter((n) => !taken.has(n)).slice(0, delays.length)
  return names.map((n, i) => friend(n, i, now + delays[i]))
}

/** "Join with a link": a friend's group project that's already under way */
export function joinedGroup(code, now = Date.now()) {
  const name =
    code
      .replace(/^.*\/g\//, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .trim() || 'Group project'
  const timmy = friend('Timmy', 0, now - 864e5)
  const rachel = friend('Rachel', 1, now - 864e5)
  const john = friend('John', 2, now - 864e5)
  return {
    ...newGroup({ name, color: 'periwinkle', style: 'bear' }),
    invited: true,
    members: [timmy, rachel, john],
    steps: [
      step('Pick a topic', timmy.id, true),
      step('Find 5 sources', rachel.id, true),
      step('Write the outline', timmy.id),
      step('Make the slides', rachel.id),
      step('Write the script'),
      step('Rehearse together'),
    ],
  }
}

export const joined = (g, now = Date.now()) => g.members.filter((m) => now >= m.joinAt)

export function progress(g) {
  const done = g.steps.filter((s) => s.done).length
  return { done, total: g.steps.length, open: g.steps.filter((s) => !s.owner && !s.done).length }
}

/**
 * Move the simulated friends forward to `now`. Each joined friend, when it's their turn, finishes
 * a step they own or else claims an open one (never more than their fair share, so there's
 * always something left for you). Returns { group, events } or null if nothing happened.
 */
export function simulate(g, now = Date.now()) {
  const people = joined(g, now)
  if (!people.length) return null
  let steps = g.steps
  const events = []
  const fair = Math.ceil(g.steps.length / (people.length + 1))
  const members = g.members.map((m) => {
    if (now < m.joinAt || now < m.nextAt) return m
    const mine = steps.filter((s) => s.owner === m.id)
    const todo = mine.find((s) => !s.done)
    if (todo) {
      steps = steps.map((s) => (s.id === todo.id ? { ...s, done: true, doneAt: now } : s))
      events.push(`${m.name} finished “${todo.text}”`)
    } else {
      const open = steps.find((s) => !s.owner && !s.done)
      if (open && mine.length < fair) {
        steps = steps.map((s) => (s.id === open.id ? { ...s, owner: m.id } : s))
        events.push(`${m.name} took “${open.text}”`)
      }
    }
    return { ...m, nextAt: now + rand(12e3, 28e3) }
  })
  const changed = members.some((m, i) => m !== g.members[i])
  return changed ? { group: { ...g, members, steps }, events } : null
}
