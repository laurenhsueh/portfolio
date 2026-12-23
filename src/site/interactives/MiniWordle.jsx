import { useCallback, useEffect, useRef, useState } from 'react'

// CRAFT's description is from the Figma. The other three are drafts for Lauren to confirm.
const WORDS = [
  {
    word: 'CRAFT',
    about:
      "At McCarthy, craft means the skilled craft professionals who are the heart of the company's building work, bringing talent, safety, and hands-on expertise to every jobsite.",
  },
  {
    word: 'CRANE',
    about:
      'The tower and mobile cranes that lift steel, concrete, and equipment into place. On a big site, the crane schedule drives the whole day.',
  },
  {
    word: 'TRUSS',
    about: 'A frame of triangles that carries a roof or floor across a wide span without columns in the way.',
  },
  {
    word: 'GRADE',
    about:
      'The finished level of the ground. Getting the site to grade is one of the first jobs before a foundation goes in.',
  },
]
const ROWS = 6
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']
// the sample board from the Figma leaderboard, with "You" slotted in by your score
const BOARD = [
  ['Alex Rivera', 1],
  ['Sam Chen', 2],
  ['Morgan Blake', 4],
]

/** 'correct' | 'present' | 'absent' per letter, counting repeated letters properly */
function score(guess, word) {
  const res = Array(5).fill('absent')
  const left = {}
  for (let i = 0; i < 5; i++) {
    if (guess[i] === word[i]) res[i] = 'correct'
    else left[word[i]] = (left[word[i]] || 0) + 1
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] !== 'correct' && left[guess[i]]) {
      res[i] = 'present'
      left[guess[i]]--
    }
  }
  return res
}

const RANK = { absent: 1, present: 2, correct: 3 }

/** A playable McCarthy Wordle: six guesses, then the word's meaning and a sample leaderboard. */
export default function MiniWordle() {
  const [round, setRound] = useState(0)
  const [guesses, setGuesses] = useState([])
  const [current, setCurrent] = useState('')
  const [note, setNote] = useState('')
  const boardRef = useRef(null)
  const { word, about } = WORDS[round % WORDS.length]
  const won = guesses.includes(word)
  const done = won || guesses.length === ROWS

  // the latest guess-in-progress, so fast typing never submits a stale row
  const currentRef = useRef('')
  const setCur = (v) => {
    currentRef.current = v
    setCurrent(v)
  }

  const press = useCallback(
    (k) => {
      if (done) return
      setNote('')
      const cur = currentRef.current
      if (k === 'ENTER') {
        if (cur.length < 5) return setNote('Five letters, please.')
        setGuesses((g) => [...g, cur])
        setCur('')
      } else if (k === 'DEL') setCur(cur.slice(0, -1))
      else if (/^[A-Z]$/.test(k) && cur.length < 5) setCur(cur + k)
    },
    [done],
  )

  // physical keyboard, only while the board has focus so it never hijacks page typing
  useEffect(() => {
    const el = boardRef.current
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key === 'Backspace' ? 'DEL' : e.key === 'Enter' ? 'ENTER' : e.key.toUpperCase()
      if (k === 'DEL' || k === 'ENTER' || /^[A-Z]$/.test(k)) {
        e.preventDefault()
        press(k)
      }
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  }, [press])

  const keyState = {}
  guesses.forEach((g) =>
    score(g, word).forEach((st, i) => {
      if (!keyState[g[i]] || RANK[st] > RANK[keyState[g[i]]]) keyState[g[i]] = st
    }),
  )

  const next = () => {
    setRound((r) => r + 1)
    setGuesses([])
    setCur('')
    setNote('')
    boardRef.current?.focus()
  }

  const rows = Array.from({ length: ROWS }, (_, r) => {
    if (r < guesses.length) return { letters: guesses[r], states: score(guesses[r], word) }
    if (r === guesses.length && !done) return { letters: current.padEnd(5), states: Array(5).fill('typing') }
    return { letters: '     ', states: Array(5).fill('empty') }
  })

  const you = won ? guesses.length : null
  const board = [...BOARD, ...(you ? [['You', you]] : [])].sort((a, b) => a[1] - b[1])

  return (
    <figure className="wordle">
      <div className="wordle-stage">
        <div
          className="wordle-game"
          ref={boardRef}
          tabIndex={0}
          role="group"
          aria-label="McCarthy Wordle. Type letters, Enter to guess, Backspace to delete."
        >
          <p className="wordle-head">McCARTHY WORDLE</p>
          <p className="wordle-sub">Get 6 chances to guess a 5-letter word.</p>
          <div className="wordle-grid">
            {rows.map((row, r) => (
              <div key={r} className="wordle-row">
                {row.states.map((st, i) => (
                  <span key={i} className={`wordle-cell is-${st}`}>
                    {row.letters[i].trim()}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <p className="wordle-note" aria-live="polite">
            {note || (won ? `Got it in ${guesses.length}!` : done ? `The word was ${word}.` : ' ')}
          </p>
          <div className="wordle-keys">
            {KEYS.map((line, i) => (
              <div key={line} className="wordle-keyrow">
                {i === 2 && (
                  <button type="button" className="wordle-key is-wide is-del" onClick={() => press('DEL')}>
                    Delete
                  </button>
                )}
                {[...line].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`wordle-key is-${keyState[k] || 'unused'}`}
                    onClick={() => press(k)}
                  >
                    {k}
                  </button>
                ))}
                {i === 2 && (
                  <button type="button" className="wordle-key is-wide is-enter" onClick={() => press('ENTER')}>
                    Enter
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="wordle-side">
        {done ? (
          <>
            <p className="wordle-reveal-kicker">{won ? 'Congratulations!' : 'Nice try'}</p>
            <h3 className="wordle-reveal-word">
              The word was <span>{word}</span>
            </h3>
            <p className="wordle-about">{about}</p>
            <p className="wordle-board-title">Today&apos;s leaderboard</p>
            <ol className="wordle-board">
              {board.map(([name, n]) => (
                <li key={name} className={name === 'You' ? 'is-you' : undefined}>
                  <span>{name}</span>
                  <span>
                    {n} {n === 1 ? 'guess' : 'guesses'}
                  </span>
                </li>
              ))}
            </ol>
            <button type="button" className="tour-btn" onClick={next}>
              Play another word
            </button>
          </>
        ) : (
          <>
            <h3 className="wordle-reveal-word">Interactive demo</h3>
            <p className="wordle-about">
              Today’s word is something you’d hear on a job site. Type, or tap the keys.
            </p>
            <ul className="wordle-key-list">
              <li>
                <span className="wordle-cell is-correct">A</span> Right letter, right spot
              </li>
              <li>
                <span className="wordle-cell is-present">B</span> In the word, wrong spot
              </li>
              <li>
                <span className="wordle-cell is-absent">C</span> Not in the word
              </li>
            </ul>
          </>
        )}
      </div>
    </figure>
  )
}
