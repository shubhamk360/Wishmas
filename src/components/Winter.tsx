import { memo } from 'react'

export const Snow = memo(function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 50 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 101) + '%',
            animationDuration: 13 + (i % 13) + 's',
            animationDelay: -((i * 7.9) % 28) + 's',
            width: 2 + (i % 5),
            opacity: 0.25 + (i % 6) * 0.09,
          }}
        />
      ))}
    </div>
  )
})

export const Lights = memo(function Lights() {
  const colors = ['#ffcf36', '#54eac0', '#ff818e', '#8adfff', '#ffefaf']
  return (
    <div className="lights" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) => (
        <svg key={i} viewBox="0 0 86 56">
          <path d="M-1 3Q43 31 87 3" fill="none" stroke="#512032" strokeWidth="3" />
          <g
            style={{ color: colors[i % 5], animationDelay: -(i % 7) * 0.7 + 's' }}
            transform={'rotate(' + (i % 2 ? -10 : 12) + ' 43 18)'}
          >
            <rect x="37" y="16" width="12" height="10" rx="3" fill="#342437" />
            <path d="M38 24Q27 45 43 47Q59 45 48 24Z" fill="currentColor" />
            <path d="M39 30L38 36" stroke="white" strokeWidth="3" strokeLinecap="round" />
          </g>
        </svg>
      ))}
    </div>
  )
})

export function Mail({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 78" className={className} aria-hidden="true">
      <g stroke="#6d2b28" strokeWidth="3" strokeLinejoin="round" transform="rotate(-12 50 39)">
        <rect x="9" y="13" width="82" height="54" rx="6" fill="#fff8dc" />
        <path d="M12 64L47 35Q50 32 54 35L88 64" fill="#ffedbc" />
        <path d="M10 16L46 44Q50 47 54 44L90 16" fill="#fffaf0" />
        <path d="M50 55Q31 42 42 36Q46 34 50 39Q56 32 61 38Q67 44 50 55" fill="#ee2947" />
        <path d="M17 21H83" strokeDasharray="7 6" stroke="#ee2947" />
      </g>
    </svg>
  )
}

export function Village({ id }: { id: string }) {
  return (
    <svg
      className="village"
      viewBox="0 0 1440 144"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <g id={id + 'fir'}>
          <path fill="#6f3942" d="M-4 0v-26h8V0z" />
          <path
            d="M0-102L-20-62L-12-64L-29-34L-18-36L-36-9Q0-2 36-9L18-36L29-34L12-64L20-62Z"
            fill="#075647"
          />
          <path
            d="M0-104L-19-67Q-12-64-6-72Q0-64 7-73Q13-67 18-68ZM-12-58L-27-35Q-16-33-11-40Q-3-33 1-42Q15-32 24-38L13-58Q4-47-12-58ZM-20-30L-36-9Q-24-3-16-12Q-8-3 2-12Q13-4 18-13Q28-4 36-10L24-25Q13-17 0-23Q-10-16-20-30"
            fill="#fffaf0"
          />
        </g>
        <g id={id + 'home'} stroke="#552f3a" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M-25 0V-41L0-68L25-41V0Z" fill="currentColor" />
          <path d="M11-52V-76H21V-43" fill="#da3543" />
          <path d="M-34-39L0-77L34-39L29-35L0-64L-29-35Z" fill="#88413b" />
          <path
            d="M-34-44L-3-79Q0-82 4-79L33-47Q42-35 31-38L0-69L-29-38Q-42-33-34-44"
            stroke="none"
            fill="#fff"
          />
          <path d="M-17-25H-5V-11H-17ZM5 0V-25H16V0" fill="#ffcf44" />
          <circle cy="-42" r="6" fill="#fff49c" />
          <path d="M-11-25V-11M-17-18H-5" />
          <path
            d="M16-82q-9-10 3-16t1-12"
            stroke="white"
            opacity=".6"
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      </defs>
      <path
        d="M0 58Q137 49 252 109Q370 54 524 102T852 109T1172 89Q1300 45 1440 61V144H0Z"
        fill="#fff"
        opacity=".27"
      />
      {[0, 1].map((i) => (
        <g key={i} transform={i ? 'translate(1440 0) scale(-1 1)' : ''}>
          <use href={'#' + id + 'fir'} transform="translate(14 127) scale(1.18)" />
          <use
            href={'#' + id + 'home'}
            transform="translate(85 113) scale(.94)"
            color={i ? '#f6ad44' : '#ed6358'}
          />
          <use
            href={'#' + id + 'home'}
            transform="translate(134 120) scale(.69)"
            color={i ? '#e85653' : '#82d8c0'}
          />
          <use href={'#' + id + 'fir'} transform="translate(175 123) scale(.8)" />
          <use href={'#' + id + 'fir'} transform="translate(218 129) scale(.5)" />
        </g>
      ))}
      <path
        fill="#fffaee"
        d="M0 102Q80 83 190 111T410 115Q490 93 651 116T973 113Q1100 90 1210 109T1440 94V145H0Z"
      />
    </svg>
  )
}
