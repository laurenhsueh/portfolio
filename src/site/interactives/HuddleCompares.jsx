import Compare from './Compare'

const IMG = '/case-studies/huddle/'

/** V1 community page vs. V2 (with the People tab), as phone screens. */
export function V1V2Compare() {
  const phone = (f, alt) => <img src={`${IMG}${f}.png`} alt={alt} width="402" height="874" draggable="false" />
  return (
    <Compare
      className="compare-phone"
      before={phone('v1-community', 'V1 community page with Feed and Overview tabs')}
      after={phone('community-people', 'V2 community page with Posts, People, and Overview tabs')}
      beforeLabel="V1"
      afterLabel="V2"
      label="Drag to compare a community page in V1 and V2"
    />
  )
}

/** The same component set twice; only the corner radius changes (recreated from the Figma). */
function BrandSheet() {
  return (
    <div className="brand-sheet">
      <div className="brand-row">
        <span className="brand-btn is-solid">Join</span>
        <span className="brand-btn">Follow</span>
        <span className="brand-btn">See more →</span>
      </div>
      <div className="brand-search">⌕ Search</div>
      <div className="brand-card">
        <div className="brand-card-img" />
        <div className="brand-card-body">
          <strong>West Coast Office</strong>
          <span>The downtown office supports work across healthcare, education…</span>
        </div>
        <span className="brand-chip">Joined</span>
      </div>
      <div className="brand-row">
        <span className="brand-tag">Urgent</span>
        <span className="brand-tag is-soft">In process</span>
        <span className="brand-avatar" />
        <span className="brand-avatar" />
        <span className="brand-fab">+</span>
      </div>
    </div>
  )
}

export function BrandCompare() {
  return (
    <Compare
      className="compare-brand"
      before={
        <div className="brand-stage is-sharp">
          <BrandSheet />
        </div>
      }
      after={
        <div className="brand-stage is-round">
          <BrandSheet />
        </div>
      }
      beforeLabel="McCarthy brand"
      afterLabel="Huddle"
      label="Drag to compare. Same colors and type, McCarthy's sharp corners on the left, Huddle's rounded ones on the right."
    />
  )
}
