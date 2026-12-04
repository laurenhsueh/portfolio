import Compare from './Compare'

const IMG = '/case-studies/elephant/'

/** V2's weekly bite race vs. V3's shared group task, as phone screens. */
export function GroupsCompare() {
  const phone = (f, alt) => <img src={`${IMG}${f}.webp`} alt={alt} width="390" height="850" draggable="false" />
  return (
    <Compare
      className="compare-phone"
      before={phone('v2-group', 'V2 group: a weekly bite goal with a podium of friends')}
      after={phone('v3-group', 'V3 group: one shared task where each friend claims steps')}
      beforeLabel="V2"
      afterLabel="V3"
      label="Drag to compare a group in V2 (a race) and V3 (a shared task)"
    />
  )
}
