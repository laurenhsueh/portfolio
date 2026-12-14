/**
 * Elephant's Work card art: the Blender product render (phone balanced on the wooden letter
 * blocks, on a brass plate, with window light and a tree shadow), from elephant.blend's CAM Hero.
 * The gravity animation is still rendering; once it's done it can play on hover like Huddle's.
 *
 * The earlier CSS-built tap-through is kept in ElephantArtTapThrough.jsx (not rendered).
 */
const SRC = '/case-studies/elephant/art/hero-render.webp'

export default function ElephantArt() {
  return (
    <img
      className="ha-hero"
      src={SRC}
      alt=""
      width="1600"
      height="1600"
      loading="lazy"
      decoding="async"
    />
  )
}
