/** What people struggled with, each above the part of the design that answers it. */
export default function Answers({ base, items }) {
  return (
    <ul>
      {items.map(([gap, img, fix, alt]) => (
        <li key={img}>
          <p>{gap}</p>
          <figure>
            <img src={`${base}${img}.webp`} alt={alt} width="804" height="840" loading="lazy" />
            <figcaption>{fix}</figcaption>
          </figure>
        </li>
      ))}
    </ul>
  )
}
