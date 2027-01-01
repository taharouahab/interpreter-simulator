const line = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

/** The interpreter and the operator work with a headset. */
export const HeadsetIcon = () => (
  <svg {...line}>
    <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
    <rect x="3" y="13" width="4" height="6" rx="1.8" />
    <rect x="17" y="13" width="4" height="6" rx="1.8" />
    <path d="M19 19c0 1.7-2 2.6-5 2.6" />
    <circle cx="12.6" cy="21.6" r="1.1" />
  </svg>
)

/** Everyone else is on a phone. */
export const PhoneIcon = () => (
  <svg {...line}>
    <path d="M5.6 3.4 8 3a1 1 0 0 1 1.1.6l1.4 3.5a1 1 0 0 1-.3 1.1L8.5 9.6c1.1 2.6 3.2 4.7 5.9 5.9l1.4-1.7a1 1 0 0 1 1.1-.3l3.5 1.4a1 1 0 0 1 .6 1.1l-.4 2.4a3 3 0 0 1-3 2.5C9.6 20.6 3 14 3 6.4a3 3 0 0 1 2.6-3Z" />
    <path d="M13.5 8a2.5 2.5 0 0 1 2.5 2.5M13.5 5a5.5 5.5 0 0 1 5.5 5.5M13.5 2a8.5 8.5 0 0 1 8.5 8.5" />
  </svg>
)
