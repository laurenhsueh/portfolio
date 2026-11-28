// Archive: finished and removed elephants. Restore, or delete forever.
import { useState } from 'react'
import { Icon, Svg } from '../art/Art'
import { COLORS, finishedLabel } from '../model'
import { BackHeader, Button, Sheet, useApp } from '../ui'

export default function Archive() {
  const { state, dispatch, toast, snapshot } = useApp()
  const [menu, setMenu] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const archived = state.elephants.filter((e) => e.archived).sort((a, b) => b.archivedAt - a.archivedAt)
  const finished = archived.filter((e) => e.archived === 'finished')
  const removed = archived.filter((e) => e.archived === 'removed')

  const restore = (e) => {
    const snap = snapshot()
    dispatch({ type: 'restore', id: e.id })
    toast(`${e.name} is back on your plate`, snap)
    setMenu(null)
  }

  const Row = ({ e }) => (
    <div className="el-archrow" style={{ background: COLORS[e.color].surface }}>
      <div className="el-grow el-minw0">
        <div className="el-h2 el-ellipsis">{e.name}</div>
        <div className="el-caption el-secondary">
          {e.archived === 'finished'
            ? finishedLabel(e.finishedAt)
            : `${e.bites.filter((b) => b.done).length} of ${e.bites.length} bites eaten`}
        </div>
      </div>
      <button type="button" className="el-smallpill" onClick={() => restore(e)}>
        Restore
      </button>
      <button
        type="button"
        className="el-more"
        aria-label={`More options for ${e.name}`}
        aria-expanded={menu === e.id}
        onClick={() => setMenu(menu === e.id ? null : e.id)}
      >
        <Svg art={Icon.more} className="el-icon20" />
      </button>
      {menu === e.id && (
        <div className="el-menu el-menu--arch" role="menu">
          <button type="button" role="menuitem" onClick={() => restore(e)}>
            Restore
          </button>
          <button
            type="button"
            role="menuitem"
            className="is-danger"
            onClick={() => {
              setConfirm(e)
              setMenu(null)
            }}
          >
            <TrashIcon /> Delete forever
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div
      className="el-screen el-pad"
      onClick={(ev) => menu && !ev.target.closest('.el-menu, .el-more') && setMenu(null)}
    >
      <div className="el-stack16">
        <BackHeader title="Archive" />
        <p className="el-body2 el-secondary">Finished and removed elephants live here. Restore one any time.</p>
        <h2 className="el-h3">Finished ({finished.length})</h2>
        {finished.length ? (
          finished.map((e) => <Row key={e.id} e={e} />)
        ) : (
          <p className="el-body2 el-secondary">Nothing finished yet.</p>
        )}
        <h2 className="el-h3 el-mt8">Removed ({removed.length})</h2>
        {removed.length ? (
          removed.map((e) => <Row key={e.id} e={e} />)
        ) : (
          <p className="el-body2 el-secondary">Nothing removed.</p>
        )}
      </div>

      <Sheet open={Boolean(confirm)} onClose={() => setConfirm(null)} label="Delete forever?">
        {confirm && (
          <div className="el-stack16 el-w100">
            <h2 className="el-h1">Delete forever?</h2>
            <p className="el-body el-secondary">
              This removes “{confirm.name}” and all its bites. You can’t undo this.
            </p>
            <Button
              kind="danger"
              onClick={() => {
                dispatch({ type: 'deleteForever', id: confirm.id })
                setConfirm(null)
                toast('Deleted forever')
              }}
            >
              Delete forever
            </Button>
            <Button kind="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
          </div>
        )}
      </Sheet>
    </div>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="el-icon20" aria-hidden>
      <path
        d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6M14 10v6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
