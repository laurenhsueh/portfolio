import HoverVideoArt from './HoverVideoArt'

/**
 * Record Player Lamp's Work card art: Lauren's cover photo of the lamp glowing pink, and on hover her own
 * 10 s square edit of the lamp (records swapped on, the light cycling teal, purple, yellow, pink). Her hand
 * is in frame from the first frame, and it fades in quickly so the cut from the photo shows right away.
 * Originals: case-studies/record-player-lamp/assets (lamp-hover-edit.mov).
 */
const ART = '/case-studies/record-player-lamp/art/'

export default function LampArt() {
  return <HoverVideoArt still={`${ART}still.webp`} video={`${ART}hover.mp4`} quick />
}
