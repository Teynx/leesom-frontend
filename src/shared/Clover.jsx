import { useId } from 'react'

export default function Clover({ complete = false }) {
  const leaf = useId()
  return <svg aria-hidden="true" className={complete ? 'fit-clover complete' : 'fit-clover'} viewBox="0 0 40 40" width="48" fill="#00bf80">
    <defs><path id={leaf} d="M18 22C14 22 2 22 2 15a5.4 5.4 0 0 1 5.6-5.4A5.4 5.4 0 0 1 13 4c7 0 6 12 5 18Z" /></defs>
    <path d="M18 20C20 30 16 35 11 38" fill="none" stroke="#00bf80" strokeWidth="3" strokeLinecap="round" />
    {[0, -90, 180, 90].map((angle, i) =>
      <g key={angle} transform={i === 3 ? 'translate(4 -3)' : ''}>
        <use href={'#' + leaf} transform={`rotate(${angle} 18 21)`} fill={i === 3 ? '#007a53' : undefined} />
      </g>)}
  </svg>
}
