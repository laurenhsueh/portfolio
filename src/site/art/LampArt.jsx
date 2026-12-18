import HoverVideoArt from './HoverVideoArt'

/**
 * Record Player Lamp's Work card art: Lauren's cover photo of the lamp glowing pink, and on hover her
 * phone clip, cropped square, of swapping coloured records on as the light changes colour. The photo
 * is a different shot from the clip, so hover is a quick cut rather than a seamless start.
 * The clip was iPhone HDR, so it's converted to standard range first (macOS avconvert) or it looks
 * washed out. It starts 1.4 s in, with her hand already in frame, and fades in quickly so it shows
 * right away. Originals: case-studies/record-player-lamp/assets.
 */
const ART = '/case-studies/record-player-lamp/art/'

export default function LampArt() {
  return <HoverVideoArt still={`${ART}still.webp`} video={`${ART}hover.mp4`} quick />
}
