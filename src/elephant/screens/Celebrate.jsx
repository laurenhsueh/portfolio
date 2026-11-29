// "Task done!": the elephant's pieces roll in and snap together, in that task's colours.
import { useEffect, useRef } from 'react'
import { AnimalArt } from '../art/Art'
import { COLORS } from '../model'
import { useApp } from '../ui'

export default function Celebrate({ params }) {
  const { state, dispatch, nav } = useApp()
  const e = state.elephants.find((x) => x.id === params.id)
  const gone = useRef(false)
  const back = () => {
    if (gone.current) return
    gone.current = true
    nav.reset('home')
    // the first time a task is done: spotlight it and show how to clear it
    if (!state.tips.remove && e) dispatch({ type: 'tour', step: 'remove', tipFor: e.id })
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
        <h1 className="el-display el-display--sm">Task done!</h1>
        <p className="el-body2">You finished {e.name}, one step at a time.</p>
        <button type="button" className="el-btn el-btn--white" onClick={back} autoFocus>
          Back to my tasks
        </button>
      </div>
    </div>
  )
}
