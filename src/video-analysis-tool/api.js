// Talks to the analysis server in ./server.
import { useEffect, useState } from 'react'
import { API_URL } from './config'

async function request(path, init) {
  let res
  try {
    res = await fetch(API_URL + path, init)
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.")
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : null
    throw new Error(detail || `Something went wrong (${res.status}). Try again.`)
  }
  return data
}

export const post = (path, body) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/** Same checks the server makes, so a bad link is caught before any request. */
const PLATFORMS = [
  ['YouTube', /^https?:\/\/(www\.|m\.)?(youtube\.com\/(shorts\/|watch\?(.*&)?v=)|youtu\.be\/)[\w-]{6,}/],
  ['Instagram', /^https?:\/\/(www\.)?instagram\.com\/(reels?|p|tv)\/[\w-]+/],
  [
    'TikTok',
    /^https?:\/\/((www|m)\.)?tiktok\.com\/(@[\w.-]+\/video\/\d+|t\/[\w-]+)|^https?:\/\/(vm|vt)\.tiktok\.com\/[\w-]+/,
  ],
]
export function platformOf(raw) {
  let url = raw.trim()
  if (url && !/^https?:\/\//.test(url)) url = 'https://' + url
  const hit = PLATFORMS.find(([, rx]) => rx.test(url))
  return hit ? { platform: hit[0], url } : null
}

export const STAGES = [
  ['download', 'Downloading the video'],
  ['frames', 'Reading key frames'],
  ['transcribe', 'Listening to the audio'],
  ['analyze', 'Finding what makes it work'],
]

/** Starts a breakdown. Returns { job } to poll, or { result } when the server already has it. */
export const startBreakdown = (url, code) => post('/breakdown', { url, code })

/** Starts writing scripts. The server doesn't need the frame images. */
export function startScripts(breakdown, brand, code) {
  const { frames, frame_times, thumb, ...slim } = breakdown // eslint-disable-line no-unused-vars
  return post('/scripts', { breakdown: slim, brand, code })
}

/** { stage, result?, error? }. Throws an error with expired = true when the server no longer has the job. */
export async function pollJob(id) {
  try {
    return await request(`/jobs/${id}`, { cache: 'no-store' })
  } catch (e) {
    if (/expired/.test(e.message)) e.expired = true
    throw e
  }
}

/** Every video link in a paste: split on new lines, commas and spaces. */
export function parseLinks(text) {
  const seen = new Set()
  const links = []
  const bad = []
  for (const part of text.split(/[\s,]+/).filter(Boolean)) {
    const hit = platformOf(part)
    if (!hit) bad.push(part)
    else if (!seen.has(hit.url)) {
      seen.add(hit.url)
      links.push(hit)
    }
  }
  return { links, bad }
}

/** A preview image for any supported link, made by the server (Instagram and TikTok can't be hotlinked). */
export const thumbUrl = (url) => `${API_URL}/thumb?url=${encodeURIComponent(url)}`

/** YouTube's video id, for the embedded player. */
export function youtubeId(url) {
  return url.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{6,})/)?.[1] || null
}

/**
 * Checks the analysis server. Free hosts sleep when idle (and restart on each deploy), answering with
 * errors or nothing for a minute or more while they wake, so keep retrying for up to 5 minutes.
 */
export function useServer() {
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
