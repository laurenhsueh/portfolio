// Suggested bites, worked out on the device from the elephant's name, its details, voice-note
// transcripts and file text. Plain rules, no AI service: lists and rubric lines become bites
// first, then "I need X, Y and Z" phrases, then a starter set for the kind of task.

const NUMBERS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }

// words that already start a bite
const VERBS =
  'add ask book build buy call check choose clean code collect compare create debug decide design do draft edit email find finish fix gather get learn list make memorize meet order outline pack pick plan practice prepare present print proofread read record research review revise run schedule send set sketch solve start study submit summarize take test try update upload watch write'.split(
    ' ',
  )

// noun → the verb that goes with it
const VERB_FOR = [
  [/print|printed/, 'Print'],
  [/sketch|drawing|mockup|wireframe|layout|logo|poster|moodboard/, 'Make'],
  [/type study|study/, 'Do'],
  [
    /essay|paper|report|draft|intro|conclusion|paragraph|summary|reflection|script|abstract|cover letter|email|readme/,
    'Write',
  ],
  [/slide|deck|presentation|video|website|site|prototype|model|menu|portfolio|diagram|chart/, 'Make'],
  [/chapter|reading|article|book/, 'Read'],
  [/problem|exercise|worksheet|homework|question|set\b/, 'Solve'],
  [/test|quiz|exam/, 'Prepare for'],
  [/research|source|reference/, 'Gather'],
  [/interview|survey/, 'Run'],
  [/code|function|feature|bug|app|program/, 'Build'],
]

const TEMPLATES = [
  [
    /essay|paper|report|thesis|writing|article/,
    [
      'Pick a thesis',
      'Gather sources',
      'Outline the argument',
      'Write the intro',
      'Body paragraphs',
      'Conclusion',
      'Proofread and submit',
    ],
  ],
  [
    /exam|midterm|final(?! proj)|quiz|test\b/,
    [
      'List the topics',
      'Review your notes',
      'Make a study sheet',
      'Do practice problems',
      'Take a timed practice test',
    ],
  ],
  [
    /presentation|slides|deck|pitch|talk/,
    ['Outline the story', 'Draft the slides', 'Add visuals', 'Rehearse once', 'Final pass'],
  ],
  [
    /code|python|java|app|program|website|site|cs\b|csci/,
    ['Set up the project', 'Sketch the plan', 'Build the core', 'Test it', 'Write the README', 'Submit'],
  ],
  [
    /design|pod|poster|logo|brand|menu|portfolio|ux|ui/,
    [
      'Research and moodboard',
      'Sketch 3 layouts',
      'Pick the typefaces',
      'Build the final',
      'Get feedback',
      'Export and submit',
    ],
  ],
  [
    /lab|bio|chem|physics|science/,
    ['Read the lab handout', 'Collect the data', 'Make the graphs', 'Write the lab report'],
  ],
  [/read|book|chapter/, ['Skim the chapter', 'Read and take notes', 'Write a short summary']],
  [
    /apply|application|resume|internship|job/,
    ['Update your resume', 'Write the cover letter', 'Ask for a reference', 'Submit the application'],
  ],
  [/move|moving|trip|travel|pack/, ['Make a list', 'Book what needs booking', 'Pack', 'Confirm the details']],
  [/clean|room|house|garage/, ['Clear the floor', 'Sort what to keep', 'Wipe the surfaces', 'Take out the trash']],
]

const GENERIC = [
  'Write down what done looks like',
  'Do the first small piece',
  'Keep going on the main part',
  'Review it',
  'Finish and submit',
]

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const tidy = (s) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—•*·\d.)]+/, '')
    .replace(/[.;:,!]+$/, '')
    .trim()

function toBite(phrase) {
  let p = tidy(phrase)
    .replace(/^(i|we|you)\s+(need|have|want|got)\s+to\s+/i, '')
    .replace(/^(i|we|you)\s+(need|have|want|got)\s+/i, '')
    .replace(/^(to|and|then|also|plus)\s+/i, '')
    .replace(/^(a|an|the|my|our)\s+/i, '')
  if (!p || p.split(' ').length > 9 || p.length < 3) return null
  p = p.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, (w) => NUMBERS[w.toLowerCase()])
  const first = p.split(' ')[0].toLowerCase()
  if (VERBS.includes(first)) return cap(p)
  const rule = VERB_FOR.find(([re]) => re.test(p.toLowerCase()))
  const verb = rule ? rule[1] : 'Do'
  // "a printed final menu" → "Print the final menu"
  if (verb === 'Print') return `Print the ${p.replace(/printed\s+/i, '').replace(/^(a|an|the)\s+/i, '')}`
  return `${verb} ${/^\d/.test(p) ? '' : 'the '}${p}`.replace(/\s+/g, ' ')
}

/** bullets / numbered lines, and rubric lines like "Typography — 20 points" */
function fromLines(text) {
  const out = []
  for (const raw of text.split(/\n+/)) {
    const line = raw.trim()
    const rubric = line.match(/^(.{3,60}?)\s*[—–\-:(]\s*\d+\s*(points?|pts|%)/i)
    if (rubric) {
      out.push(cap(tidy(rubric[1])))
      continue
    }
    if (/^([-•*·]|\d+[.)]|\[ ?\])\s+/.test(line)) {
      const b = toBite(line)
      if (b) out.push(b)
    }
  }
  return out
}

/** "I need three layout sketches, a type study, and a printed final menu" */
function fromNeeds(text) {
  const out = []
  const re = /\b(?:need(?:s)? to|need(?:s)?|have to|must|should|want to|going to|gotta)\s+([^.!?\n]+)/gi
  let m
  while ((m = re.exec(text))) {
    const clause = m[1]
      .replace(/\b(it'?s|it is)\s+due\b.*$/i, '')
      .replace(/\bby\s+(tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b.*/i, '')
    clause
      .split(/,\s*(?:and\s+|then\s+)?|\s+and\s+(?:then\s+)?|\s+then\s+/i)
      .map(toBite)
      .filter(Boolean)
      .forEach((b) => out.push(b))
  }
  return out
}

function fromTemplates(text) {
  const t = text.toLowerCase()
  const hit = TEMPLATES.find(([re]) => re.test(t))
  return hit ? hit[1] : GENERIC
}

export function suggestBites({ name = '', details = '', attachments = [] }, taken = []) {
  const sources = [details, ...attachments.map((a) => a.text || '')].filter(Boolean).join('\n')
  const all = [...fromLines(sources), ...fromNeeds(sources)]
  if (all.length < 3) all.push(...fromTemplates(`${name} ${sources}`))
  const seen = new Set(taken.map((t) => t.toLowerCase()))
  const out = []
  for (const b of all) {
    const k = b.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(b)
    if (out.length >= 6) break
  }
  return out
}

/* ── due dates mentioned in the details: "due tomorrow at 10:30" ─────────── */
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

export function findDue(text, now = new Date()) {
  const t = text.toLowerCase()
  const m = t.match(
    /\bdue\s+(?:on\s+|by\s+)?(today|tonight|tomorrow|(?:next\s+)?(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2})(?:\s*(?:at|@|by)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?)?/,
  )
  if (!m) return null
  const d = new Date(now)
  const day = m[1]
  if (day === 'tomorrow') d.setDate(d.getDate() + 1)
  else if (day === 'today' || day === 'tonight') {
    /* same day */
  } else if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(day)) {
    const [mon, num] = day.split(/\.?\s+/)
    d.setMonth(MONTHS.indexOf(mon.slice(0, 3)), +num)
    if (d < now) d.setFullYear(d.getFullYear() + 1)
  } else {
    const idx = WEEKDAYS.findIndex((w) => w.startsWith(day.replace('next ', '').slice(0, 3)))
    let add = (idx - d.getDay() + 7) % 7 || 7
    if (day.startsWith('next ')) add += add < 7 ? 7 : 0
    d.setDate(d.getDate() + add)
  }
  let allDay = true
  if (m[2]) {
    let h = +m[2]
    const pm = m[4]?.startsWith('p')
    const am = m[4]?.startsWith('a')
    if (pm && h < 12) h += 12
    if (am && h === 12) h = 0
    if (!m[4] && h < 8) h += 12 // "at 3" means 3 PM
    d.setHours(h, +(m[3] || 0), 0, 0)
    allDay = false
  } else if (day === 'tonight') {
    d.setHours(21, 0, 0, 0)
    allDay = false
  } else d.setHours(23, 59, 0, 0)
  return { at: d.toISOString(), allDay }
}
