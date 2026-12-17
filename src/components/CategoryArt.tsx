const drawings = [
  <g key="hat" transform="rotate(-10 40 40)">
    <circle cx="40" cy="14" r="10" fill="white" />
    <path d="M12 55Q13 21 40 21T68 55Z" fill="#f33c4b" />
    <path d="M15 40L24 45L32 38L40 45L48 38L56 45L65 40" stroke="#fff2ca" strokeWidth="5" />
    <rect x="8" y="52" width="64" height="15" rx="7" fill="#fff7de" />
    <path d="M20 57V62M30 57V62M40 57V62M50 57V62M60 57V62" stroke="#cd9372" />
  </g>,
  <g key="book" transform="rotate(-9 40 40)">
    <path d="M7 19H73V64Q55 60 40 69Q24 60 7 64Z" fill="#549fff" />
    <path d="M12 13Q29 11 40 20Q52 11 68 13V56Q51 54 40 63Q28 54 12 56Z" fill="#fff7d5" />
    <path d="M40 20V62M19 27L32 30M19 36L32 39M48 31L61 27M48 40L61 36" />
    <path d="M52 16V28L57 24L62 27V14" fill="#ef4056" />
  </g>,
  <g key="bear" fill="#e59346">
    <circle cx="20" cy="17" r="10" />
    <circle cx="60" cy="17" r="10" />
    <ellipse cx="40" cy="54" rx="24" ry="18" />
    <circle cx="16" cy="48" r="9" />
    <circle cx="64" cy="48" r="9" />
    <circle cx="21" cy="64" r="11" />
    <circle cx="59" cy="64" r="11" />
    <ellipse cx="40" cy="29" rx="24" ry="21" />
    <ellipse cx="40" cy="36" rx="12" ry="10" fill="#ffdf9c" />
    <path d="M26 26h1M53 26h1M38 33h4" strokeWidth="5" />
    <path d="M40 34V39M35 38Q40 43 45 38" />
    <path d="M40 54L29 48V60ZM40 54L51 48V60Z" fill="#ef3953" />
  </g>,
  <g key="sweater" transform="rotate(8 40 40)">
    <path d="M31 11Q40 25 49 11L60 16L75 45L62 52L56 40V69H24V40L18 52L5 45L20 16Z" fill="#3bb791" />
    <path d="M26 13Q40 35 54 13M24 61H56" />
    <path d="M40 31V52M31 36L49 47M31 47L49 36" stroke="white" strokeWidth="4" />
  </g>,
  <g key="cans" transform="rotate(9 40 40)">
    <path d="M10 48V36A30 30 0 0 1 70 36V48H62V36A22 22 0 0 0 18 36V48Z" fill="#b095ff" />
    <rect x="6" y="39" width="22" height="28" rx="10" fill="#9376ee" />
    <rect x="52" y="39" width="22" height="28" rx="10" fill="#9376ee" />
    <path d="M20 44V62M60 44V62M39 45V29L48 32" />
    <ellipse cx="35" cy="45" rx="4" ry="3" fill="#ffe693" />
  </g>,
  <g key="house">
    <path d="M14 32H66V69H14Z" fill="#ffaf48" />
    <path d="M52 22V10H62V31M5 34L40 5L75 34L69 42L40 18L11 42Z" fill="#f04e54" />
    <path d="M25 69V45H39V69M46 43H58V56H46Z" fill="#a3e6e5" />
    <circle cx="40" cy="30" r="5" fill="#ffe6b7" />
  </g>,
  <g key="gift" transform="rotate(-8 40 40)">
    <path d="M40 29Q6 25 18 11T40 29Q51-3 64 12T40 29" fill="#ffc438" />
    <rect x="14" y="35" width="52" height="34" rx="3" fill="#f64c75" />
    <rect x="9" y="26" width="62" height="14" rx="3" fill="#ff7693" />
    <path d="M34 26H46V69H34Z" fill="#ffdb46" />
  </g>,
]
export function CategoryArt({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 80 80"
      aria-hidden="true"
      fill="none"
      stroke="#462c32"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawings[index]}
    </svg>
  )
}
