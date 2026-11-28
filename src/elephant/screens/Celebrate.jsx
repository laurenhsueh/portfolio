// "Elephant eaten!" — the pieces roll in and snap together, in that elephant's colours.
import { useEffect, useRef } from 'react'
import { AnimalArt } from '../art/Art'
import { COLORS } from '../model'
import { useApp } from '../ui'

export default function Celebrate({ params }) {
  const { state, dispatch, nav } = useApp()
  const e = state.elephants.find((x) => x.id === params.id)
  const first = e?.name === 'Onboarding' && state.tour === 2
  const gone = useRef(false)
  const back = () => {
    if (gone.current) return
    gone.current = true
    if (first) dispatch({ type: 'tour', step: 3 })
    nav.reset('home')
  }
  const backRef = useRef(back)
  backRef.current = back
  // the celebration leaves on its own after 3 seconds
  useEffect(() => {
    const t = setTimeout(() => backRef.current(), 3000)
    return () => clearTimeout(t)
  }, [])
  if (!e) return null
  return (
    <div className="el-screen el-celebrate" style={{ background: COLORS[e.color].surface }}>
      <div className="el-celebrate-art">
        <AnimalArt style={e.style} color={e.color} size="card" className="el-roll el-roll--solid" progress={1} />
      </div>
      <div className="el-celebrate-copy">
        <span className="el-celebrate-timer" aria-hidden />
        <h1 className="el-display el-display--sm">{first ? 'You finished your first elephant.' : 'Elephant eaten!'}</h1>
        <p className="el-body2">
          {first
            ? 'Great job! That’s how it works, one bite at a time.'
            : `You devoured ${e.name}, one bite at a time.`}
        </p>
        <button type="button" className="el-btn el-btn--white" onClick={back} autoFocus>
          {first ? 'Back to my plate' : 'Back to Home'}
        </button>
      </div>
    </div>
  )
}
