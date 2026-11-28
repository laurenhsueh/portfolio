// Voice notes and files. Recording uses MediaRecorder for the audio and the browser's own
// speech recognition (Chrome, Edge, Safari) for a live transcript; nothing leaves the device.
// Audio stays in memory for the visit.
import { useCallback, useEffect, useRef, useState } from 'react'

/* ── voice-note audio, held in memory for this visit ──────────────────────── */
const audio = new Map()
export const saveAudio = (key, blob) => audio.set(key, blob)
export const loadAudio = (key) => Promise.resolve(audio.get(key) || null)
export const deleteAudio = (key) => audio.delete(key)
export const clearAudio = () => audio.clear()

const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
export const canTranscribe = Boolean(SpeechRecognition)

/**
 * Record a voice note. Returns { state: 'idle'|'recording'|'denied', seconds, level, transcript,
 * start(), stop() → Promise<{ blob, seconds, transcript }> }.
 */
export function useRecorder() {
  const [state, setState] = useState('idle')
  const [seconds, setSeconds] = useState(0)
  const [levels, setLevels] = useState(() => Array(20).fill(0.15))
  const [transcript, setTranscript] = useState('')
  const r = useRef({})

  const cleanup = useCallback(() => {
    const c = r.current
    clearInterval(c.timer)
    cancelAnimationFrame(c.raf)
    c.stream?.getTracks().forEach((t) => t.stop())
    c.ctx?.close().catch(() => {})
    try {
      c.rec?.stop()
    } catch {
      /* already stopped */
    }
    r.current = {}
  }, [])
  useEffect(() => cleanup, [cleanup])

  const start = useCallback(async () => {
    setTranscript('')
    setSeconds(0)
    let stream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setState('denied')
      return
    }
    const c = (r.current = { stream, chunks: [], finals: '', started: Date.now() })

    if (window.MediaRecorder) {
      c.mr = new MediaRecorder(stream)
      c.mr.ondataavailable = (e) => e.data.size && c.chunks.push(e.data)
      c.mr.start()
    }

    // live level meter for the waveform
    try {
      c.ctx = new (window.AudioContext || window.webkitAudioContext)()
      const an = c.ctx.createAnalyser()
      an.fftSize = 256
      c.ctx.createMediaStreamSource(stream).connect(an)
      const buf = new Uint8Array(an.frequencyBinCount)
      let last = 0
      const tick = (t) => {
        c.raf = requestAnimationFrame(tick)
        if (t - last < 90) return
        last = t
        an.getByteTimeDomainData(buf)
        let peak = 0
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128))
        const lvl = Math.min(1, 0.12 + (peak / 128) * 1.8)
        setLevels((l) => [...l.slice(1), lvl])
      }
      c.raf = requestAnimationFrame(tick)
    } catch {
      /* no meter, still records */
    }

    if (SpeechRecognition) {
      const rec = new SpeechRecognition()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = navigator.language || 'en-US'
      rec.onresult = (e) => {
        let interim = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) c.finals += res[0].transcript.trim() + ' '
          else interim += res[0].transcript
        }
        c.latest = (c.finals + interim).trim()
        setTranscript(c.latest)
      }
      // Chrome ends recognition after a pause; keep it going while we're recording
      rec.onend = () => {
        if (r.current === c && c.recording) {
          try {
            rec.start()
          } catch {
            /* ignore */
          }
        }
      }
      c.rec = rec
      try {
        rec.start()
      } catch {
        /* ignore */
      }
    }
    c.recording = true
    c.timer = setInterval(() => setSeconds(Math.floor((Date.now() - c.started) / 1000)), 250)
    setState('recording')
  }, [])

  const stop = useCallback(async () => {
    const c = r.current
    if (!c.recording) return null
    c.recording = false
    const secs = Math.max(1, Math.round((Date.now() - c.started) / 1000))
    const blob = await new Promise((resolve) => {
      if (!c.mr || c.mr.state === 'inactive') return resolve(null)
      c.mr.onstop = () => resolve(new Blob(c.chunks, { type: c.mr.mimeType || 'audio/webm' }))
      c.mr.stop()
    })
    // give recognition a beat to deliver its last result
    await new Promise((res) => setTimeout(res, 350))
    const finalText = (c.latest || c.finals || '').trim()
    setTranscript(finalText)
    cleanup()
    setState('idle')
    return { blob, seconds: secs, transcript: finalText }
  }, [cleanup])

  const cancel = useCallback(() => {
    cleanup()
    setState('idle')
  }, [cleanup])

  return { state, seconds, levels, transcript, start, stop, cancel }
}

export const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/* ── files: pull out text so it can feed suggested bites ─────────────────── */
async function pdfText(file) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const pages = []
  for (let i = 1; i <= Math.min(doc.numPages, 12); i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    // keep line breaks: a new line wherever the text moves down
    let lastY = null
    let line = ''
    const lines = []
    for (const it of content.items) {
      const y = it.transform?.[5]
      if (lastY !== null && Math.abs(y - lastY) > 2) {
        lines.push(line)
        line = ''
      }
      line += it.str
      lastY = y
    }
    lines.push(line)
    pages.push(lines.join('\n'))
  }
  return pages.join('\n\n')
}

/** → text (may be '' for images and files we can't read) */
export async function readFileText(file) {
  const name = file.name.toLowerCase()
  try {
    if (file.type === 'application/pdf' || name.endsWith('.pdf')) return (await pdfText(file)).slice(0, 20000)
    if (file.type.startsWith('text/') || /\.(txt|md|csv|rtf|html?)$/.test(name))
      return (await file.text()).slice(0, 20000)
  } catch {
    return ''
  }
  return ''
}
