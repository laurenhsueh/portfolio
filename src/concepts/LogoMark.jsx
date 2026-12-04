import { useId } from 'react'

// Lauren's mark: her butterfly, drawn in Figma (Portfolio file, node 159:1234) as an outline with
// a 44-unit inside stroke. SVG has no inside stroke, so each shape is stroked at twice the width
// and clipped to itself, which is exactly what Figma exports.
// Single colour (currentColor), so it follows the page's text colour in both themes.
// The viewBox is cropped to the artwork's bounds so it sits flush in the nav.

const WINGS =
  'M382 224.5C331.2 298.5 300.167 429 291 485C283.333 452.667 268 388 236.5 397.5C205 407 236.5 479 236.5 518.5C236.5 552.015 236.5 580.5 217 624.5C196.958 669.724 158 708 117.5 739.5C161.5 716 260.9 704.2 312.5 709C377 715 438.5 757 491.5 739.5C533.9 725.5 559.667 670.167 565 646C544 654.167 494.8 669.8 466 667C430 663.5 391 647.5 347.5 646C312.7 644.8 272.333 654.167 256.5 659C262.5 651.667 277.8 630.5 291 604.5C307.5 572 302.5 553 330 479C357.5 405 428 290 480 347.5C518 389.519 480 434.289 452.5 464.5C417 503.5 365.833 554.333 347.5 580.5C359 571.667 391.447 541.527 443 518.5C518 485 565 485 618 448C671 411 715 364 697.5 296C683.5 241.6 638.667 235.667 618 239.5C639.167 189.167 668.8 83 618 61C554.5 33.5 445.5 132 382 224.5Z'
const LOWER =
  'M608.5 611.5C583.7 555.1 480.5 560 409.5 574C491.5 522.5 680.2 456.9 731 546.5C781.8 636.1 628.5 726 548 752C589 712.5 625.869 651 608.5 611.5Z'
const STROKE = 44 // Figma's inside stroke

export default function LogoMark({ size = 44, title = 'Lauren Hsueh' }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg
      className="lh-mark"
      viewBox="114 52 631 704"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE * 2}
      strokeLinejoin="round"
    >
      <defs>
        <clipPath id={`${id}-w`}>
          <path d={WINGS} />
        </clipPath>
        <clipPath id={`${id}-l`}>
          <path d={LOWER} />
        </clipPath>
      </defs>
      <path d={WINGS} clipPath={`url(#${id}-w)`} />
      <path d={LOWER} clipPath={`url(#${id}-l)`} />
    </svg>
  )
}
