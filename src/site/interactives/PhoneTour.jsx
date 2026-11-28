import { useState } from 'react'

const IMG = '/case-studies/huddle/'
const W = 402
const H = 874

// Hotspot boxes are [x, y, width, height] in the screen's own 402 × 874 pixels.
const NAV = {
  home: { box: [8, 806, 82, 64], to: 'home', label: 'Home' },
  feed: { box: [86, 806, 80, 64], to: 'feed-for-you', label: 'Feed' },
  map: { box: [236, 806, 80, 64], to: 'map-selection', label: 'Map' },
  profile: { box: [312, 806, 82, 64], to: 'profile-overview', label: 'Profile' },
}

// The guided path. Each step highlights one thing to tap, and tapping it moves on.
const STEPS = [
  {
    screen: 'home',
    title: 'Announcements first',
    text: 'The two most urgent announcements sit at the top of Home. Tap them to see the full list.',
    tap: { box: [30, 162, 356, 316], to: 'announcements', label: 'Open announcements' },
  },
  {
    screen: 'announcements',
    title: 'One place for announcements',
    text: 'Every announcement, sorted by urgency, with filters and an Acknowledge button. The plan is for this to be the only place they get posted. Now head to the Feed.',
    tap: NAV.feed,
  },
  {
    screen: 'feed-for-you',
    title: 'Three ways to browse',
    text: 'For You mixes your communities with recommendations. My Communities is just yours. Tap Discover to look outside your region.',
    tap: { box: [262, 128, 80, 40], to: 'feed-discover', label: 'Discover tab' },
  },
  {
    screen: 'feed-discover',
    title: 'Peek into other sites',
    text: "Discover shows communities you're not in. Tap Metro University Housing to open its community.",
    tap: { box: [20, 682, 280, 50], to: 'community-posts', label: 'Open Metro University Housing' },
  },
  {
    screen: 'community-posts',
    title: 'Every community is a real job site',
    text: "You're a follower here, so you can comment but not post. Tap People to see who works on this site.",
    tap: { box: [152, 272, 80, 40], to: 'community-people', label: 'People tab' },
  },
  {
    screen: 'community-people',
    title: 'Who is on site',
    text: 'Leadership, the team, and field leads, plus the org structure. Tap Overview for the project details.',
    tap: { box: [244, 272, 92, 40], to: 'community-overview', label: 'Overview tab' },
  },
  {
    screen: 'community-overview',
    title: 'No more digging through SharePoint',
    text: "Overview (shown for the West Coast Office) has the address, type, region, and point of contact, filled in from McCarthy's backend. Tap the address to see it on the map.",
    tap: { box: [22, 372, 348, 34], to: 'map-selection', label: 'Open on the map' },
  },
  {
    screen: 'map-selection',
    title: 'The map ties it together',
    text: 'Every job site is on the map, and each one opens its community. Now tap Profile.',
    tap: NAV.profile,
  },
  {
    screen: 'profile-overview',
    title: 'Profiles like LinkedIn',
    text: 'Work info, contact, organization, and projects up front. Tap Activity.',
    tap: { box: [196, 398, 116, 42], to: 'profile', label: 'Activity tab' },
  },
  {
    screen: 'profile',
    title: 'Only the latest',
    text: "Activity shows someone's most recent post, mention, and comment, each with Show All. Head back Home for the daily game.",
    tap: NAV.home,
  },
  {
    screen: 'home',
    title: 'The daily Wordle',
    text: 'Tap the game button to play the McCarthy Wordle.',
    tap: { box: [320, 76, 70, 70], to: 'wordle-game', label: 'Open the Wordle' },
  },
  {
    screen: 'wordle-game',
    title: 'One word a day',
    text: 'A construction or McCarthy word, six guesses. Tap Enter to submit.',
    tap: { box: [332, 722, 54, 52], to: 'wordle-solved', label: 'Enter' },
  },
  {
    screen: 'wordle-solved',
    title: 'Learn what it means',
    text: 'Solving it explains the word and how it connects to McCarthy. Tap Leaderboard.',
    tap: { box: [84, 654, 234, 44], to: 'wordle-leaderboard', label: 'Leaderboard' },
  },
  {
    screen: 'wordle-leaderboard',
    title: 'A reason to come back',
    text: "That's the tour. Use the bottom nav to look around, or start over.",
  },
]

const pct = ([x, y, w, h]) => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
  width: `${(w / W) * 100}%`,
  height: `${(h / H) * 100}%`,
})

/** A clickable phone: a guided path through Huddle, with the bottom nav free to explore. */
export default function PhoneTour() {
  const [step, setStep] = useState(0)
  const [screen, setScreen] = useState(STEPS[0].screen)
  const s = STEPS[step]
  // the guide only highlights while you're on the screen the current step is about
  const onPath = screen === s.screen
  const last = step === STEPS.length - 1

  const go = (to) => {
    const next = STEPS[step + 1]
    if (onPath && s.tap && next && to === next.screen) setStep(step + 1)
    else {
      // free exploring: jump the guide to the first step that starts on this screen, if any
      const i = STEPS.findIndex((st) => st.screen === to)
      if (i >= 0) setStep(i)
    }
    setScreen(to)
  }
  const restart = () => {
    setStep(0)
    setScreen(STEPS[0].screen)
  }
  const navTargets = Object.values(NAV).filter((n) => !(onPath && s.tap === n))

  return (
    <figure className="tour" data-reveal>
      <div className="tour-phone">
        <img src={`${IMG}${screen}.png`} alt={`Huddle ${screen.replace(/-/g, ' ')} screen`} width={W} height={H} />
        {navTargets.map((n) => (
          <button key={n.label} type="button" className="tour-hit" style={pct(n.box)} aria-label={`Go to ${n.label}`} onClick={() => go(n.to)} />
        ))}
        {onPath && s.tap && (
          <button
            key={step}
            type="button"
            className="tour-hit tour-hot"
            style={pct(s.tap.box)}
            aria-label={s.tap.label}
            onClick={() => go(s.tap.to)}
          />
        )}
      </div>
      <div className="tour-side">
        <p className="tour-count">
          {step + 1} / {STEPS.length}
        </p>
        <h4 className="tour-title">{s.title}</h4>
        <p className="tour-text" aria-live="polite">
          {onPath ? s.text : 'Exploring on your own. Use the bottom nav, or jump back into the tour.'}
        </p>
        <div className="tour-actions">
          {!onPath && (
            <button type="button" className="tour-btn" onClick={() => setScreen(s.screen)}>
              Back to the tour
            </button>
          )}
          {onPath && s.tap && (
            <button type="button" className="tour-btn" onClick={() => go(s.tap.to)}>
              Next →
            </button>
          )}
          {(step > 0 || last) && (
            <button type="button" className="tour-btn tour-btn-quiet" onClick={restart}>
              Start over
            </button>
          )}
        </div>
      </div>
    </figure>
  )
}
