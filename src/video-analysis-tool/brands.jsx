// Brands: the list in the menu bar, the picker shown before writing scripts, and the "save this brand?" prompt.
import { useEffect, useRef, useState } from 'react'
import { BrandScreen, brandPayload } from './screens'
import { Button, Header, Icon } from './ui'

const describe = (b) => {
  const p = brandPayload(b)
  return [p.industry, p.goal].filter(Boolean).join(' · ')
}

export function BrandsScreen({ brands, onAdd, onEdit, onDelete }) {
  return (
    <>
      <Header title="Your brands">
        Motif writes scripts for whichever brand you pick. Brands are stored on this device.
      </Header>
      {brands.length === 0 ? (
        <div className="m-card m-empty m-reveal">
          <Icon name="user" size={32} />
          <h2 className="m-card-title">No brands yet</h2>
          <p className="m-body m-muted">Add one now, or Motif will ask the first time you write scripts.</p>
          <Button iconLeft="plus" onClick={onAdd}>
            Add a brand
          </Button>
        </div>
      ) : (
        <>
          <ul className="m-saved">
            {brands.map((b, i) => (
              <li key={b.id} className="m-card m-saved-item m-reveal" style={{ '--i': Math.min(i, 8) }}>
                <button type="button" className="m-saved-open" onClick={() => onEdit(b)}>
                  <span className="m-avatar" aria-hidden="true">
                    {(b.name || '?').trim()[0]?.toUpperCase()}
                  </span>
                  <span className="m-saved-text">
                    <span className="m-saved-title">{b.name}</span>
                    <span className="m-muted">{describe(b)}</span>
                  </span>
                  <span className="m-edit-hint">
                    <Icon name="edit" size={18} />
                    Edit
                  </span>
                </button>
                <button
                  type="button"
                  className="m-icon-btn"
                  aria-label={`Delete ${b.name}`}
                  onClick={() => onDelete(b)}
                >
                  <Icon name="trash" />
                </button>
              </li>
            ))}
          </ul>
          <div className="m-after-list">
            <Button variant="outline" iconLeft="plus" onClick={onAdd}>
              Add a brand
            </Button>
          </div>
        </>
      )}
    </>
  )
}

/** Add or edit a saved brand. */
export function BrandEditScreen({ brand, onSave, onCancel }) {
  const [draft, setDraft] = useState(brand || {})
  return (
    <BrandScreen
      brand={draft}
      setBrand={setDraft}
      onSubmit={() => onSave(draft)}
      title={brand?.id ? `Edit ${brand.name}` : 'Add a brand'}
      intro="Motif uses this to fit references to your audience, goals and team."
      submitLabel="Save brand"
      aside={
        onCancel && (
          <div className="m-row">
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        )
      }
    />
  )
}

/**
 * Before writing scripts: pick one of the saved brands, or describe one. A brand described here (rather than in
 * Brands) gets a prompt asking whether to save it, and where to find it later.
 */
export function BrandPickScreen({ brands, draft, setDraft, refTitle, onUse, onSaveBrand }) {
  const [mode, setMode] = useState(brands.length ? 'pick' : 'new')
  const [picked, setPicked] = useState(brands[0]?.id || null)
  const [asking, setAsking] = useState(false)

  if (mode === 'pick')
    return (
      <>
        <Header title="Which brand is this for?">
          Motif rewrites {refTitle ? `“${refTitle}”` : 'the reference'} for the brand you pick.
        </Header>
        <form
          className="m-card m-reveal"
          onSubmit={(e) => {
            e.preventDefault()
            onUse(brands.find((b) => b.id === picked))
          }}
        >
          <fieldset className="m-fieldset">
            <legend className="m-card-title">Your brands</legend>
            <div className="m-brand-picks">
              {brands.map((b) => (
                <label key={b.id} className={`m-brand-pick ${picked === b.id ? 'is-on' : ''}`}>
                  <input
                    type="radio"
                    name="brand"
                    value={b.id}
                    checked={picked === b.id}
                    onChange={() => setPicked(b.id)}
                  />
                  <span className="m-avatar" aria-hidden="true">
                    {(b.name || '?').trim()[0]?.toUpperCase()}
                  </span>
                  <span className="m-saved-text">
                    <span className="m-saved-title">{b.name}</span>
                    <span className="m-muted">{describe(b)}</span>
                  </span>
                  <span className="m-radio" aria-hidden="true" />
                </label>
              ))}
            </div>
          </fieldset>
          <div className="m-actions m-sticky-cta m-row-split">
            <Button variant="ghost" iconLeft="plus" onClick={() => setMode('new')}>
              Use a different brand
            </Button>
            <Button type="submit" icon="arrowRight" disabled={!picked}>
              Write scripts
            </Button>
          </div>
        </form>
      </>
    )

  return (
    <>
      <BrandScreen
        brand={draft}
        setBrand={setDraft}
        title="Tell us about your brand"
        intro={`Motif rewrites ${refTitle ? `“${refTitle}”` : 'the reference'} for your audience, goals and team.`}
        submitLabel="Write scripts"
        submitIcon="arrowRight"
        onSubmit={() => setAsking(true)}
        aside={
          brands.length > 0 && (
            <div className="m-row">
              <Button variant="ghost" iconLeft="arrowLeft" onClick={() => setMode('pick')}>
                Pick a saved brand
              </Button>
            </div>
          )
        }
      />
      <SaveBrandDialog
        open={asking}
        name={draft.name}
        first={brands.length === 0}
        onSave={() => {
          setAsking(false)
          onUse(onSaveBrand(draft))
        }}
        onSkip={() => {
          setAsking(false)
          onUse(draft)
        }}
        onClose={() => setAsking(false)}
      />
    </>
  )
}

function SaveBrandDialog({ open, name, first, onSave, onSkip, onClose }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref}
      className="m-dialog"
      aria-labelledby="m-save-brand"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <h2 className="m-card-title" id="m-save-brand">
        Save {name ? `“${name}”` : 'this brand'} for next time?
      </h2>
      <p className="m-body">
        {first ? 'Saved brands live under ' : 'It goes under '}
        <strong>
          <Icon name="user" size={16} /> Brands
        </strong>{' '}
        in the menu bar. You can edit or delete it there any time, and pick it the next time you write scripts.
      </p>
      <p className="m-hint">It’s stored on this device only.</p>
      <div className="m-row m-dialog-actions">
        <Button variant="ghost" onClick={onSkip}>
          Just this once
        </Button>
        <Button iconLeft="check" onClick={onSave}>
          Save brand
        </Button>
      </div>
    </dialog>
  )
}
