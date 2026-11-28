// Your name, the tour again, and starting over from the beginning.
import { useState } from 'react'
import { resetEverything } from '../store'
import { Avatar, BackHeader, Button, Footer, Sheet, useApp } from '../ui'

export default function Profile() {
  const { state, dispatch, nav, toast } = useApp()
  const [name, setName] = useState(state.user?.name || '')
  const [confirm, setConfirm] = useState(false)
  const plate = state.elephants.filter((e) => !e.archived).length
  const eaten = state.eaten.length

  return (
    <div className="el-screen el-pad el-between">
      <div className="el-stack24">
        <BackHeader title="You" />
        <div className="el-who">
          <Avatar color={state.user?.color} name={name || state.user?.name} size={64} />
          <div>
            <p className="el-h2">{state.user?.name}</p>
            <p className="el-body2 el-secondary">
              {plate} on your plate · {eaten} bite{eaten === 1 ? '' : 's'} eaten
            </p>
          </div>
        </div>
        <form
          className="el-stack8"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            dispatch({ type: 'setName', name: name.trim() })
            toast('Name saved')
          }}
        >
          <label className="el-body2 el-secondary" htmlFor="el-name">
            Display name
          </label>
          <div className="el-linkfield">
            <input
              id="el-name"
              className="el-bare el-grow"
              value={name}
              maxLength={40}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              type="submit"
              className="el-smallpill el-smallpill--muted"
              disabled={!name.trim() || name.trim() === state.user?.name}
            >
              Save
            </button>
          </div>
        </form>
      </div>
      <Footer>
        <Button
          kind="secondary"
          onClick={() => {
            dispatch({ type: 'replayTour' })
            nav.reset('home')
          }}
        >
          Replay the tour
        </Button>
        <Button kind="danger" onClick={() => setConfirm(true)}>
          Start over
        </Button>
      </Footer>

      <Sheet open={confirm} onClose={() => setConfirm(false)} label="Start over?">
        <div className="el-stack16 el-w100">
          <h2 className="el-h1">Start over?</h2>
          <p className="el-body el-secondary">
            This clears your elephants, groups, voice notes and name, and starts the experience from the beginning.
          </p>
          <Button
            kind="danger"
            onClick={() => {
              setConfirm(false)
              resetEverything(dispatch)
              nav.reset('splash')
            }}
          >
            Start over
          </Button>
          <Button kind="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
