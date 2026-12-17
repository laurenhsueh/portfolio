import HoverVideoArt from './HoverVideoArt'

/**
 * Huddle's Work card art: the Blender product render (phone on concrete, McCarthy light), from
 * mccarthy.blend. On hover, the screen animation plays (450 frames at 30 fps).
 *
 * The earlier CSS-built phone mockup with the tap-through lives in git history.
 */
const ART = '/case-studies/huddle/art/'

export default function HuddleArt() {
  return <HoverVideoArt still={`${ART}hero-render.webp`} video={`${ART}hover.mp4`} />
}
