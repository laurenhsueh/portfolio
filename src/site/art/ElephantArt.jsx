import HoverVideoArt from './HoverVideoArt'

/**
 * Elephant's Work card art: the Blender product render (phone balanced on the wooden letter
 * blocks, on a brass plate, with window light and a tree shadow), from elephant.blend. On hover,
 * the gravity animation plays: the stack falls apart, the phone runs through the app, and it all
 * comes back together. It's render frames 36-813 at 30 fps: the still moments are trimmed off both
 * ends by matching amounts, so it starts right on the fall and the tree shadow loops cleanly.
 *
 * Both files are cropped the same way (1760 px square at 160, 200 of the 2048 px render), so
 * recrop them together. The earlier CSS-built tap-through is in ElephantArtTapThrough.jsx (unused).
 */
const ART = '/case-studies/elephant/art/'

export default function ElephantArt() {
  return <HoverVideoArt still={`${ART}hero-render.webp`} video={`${ART}hover.mp4`} />
}
