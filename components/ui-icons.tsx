/* Значки интерфейса — одна линия, одна толщина, один размер. */

type Props = { className?: string }

function Base({ className = 'size-5', children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

export const IconStore = (p: Props) => (
  <Base {...p}>
    <path d="M4 9.5V20h16V9.5" />
    <path d="M3 9.5 5 4h14l2 5.5a3 3 0 0 1-5.6 1.6A3 3 0 0 1 12 12a3 3 0 0 1-3.4-.9A3 3 0 0 1 3 9.5Z" />
    <path d="M9.5 20v-5.5h5V20" />
  </Base>
)

export const IconPhotos = (p: Props) => (
  <Base {...p}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
    <circle cx="8.5" cy="10" r="1.4" />
    <path d="m5 16.5 4-4 3.5 3.5 2.5-2 4 3.5" />
  </Base>
)

export const IconOrders = (p: Props) => (
  <Base {...p}>
    <rect x="4.5" y="3.5" width="15" height="17" rx="2.5" />
    <path d="M8.5 9h7M8.5 13h7M8.5 17h4" />
  </Base>
)

export const IconChart = (p: Props) => (
  <Base {...p}>
    <path d="M4 19.5h16" />
    <path d="M7.5 16.5V11M12 16.5V6.5M16.5 16.5v-3.5" />
  </Base>
)

export const IconRocket = (p: Props) => (
  <Base {...p}>
    <path d="M13.5 4.5c3.5 1 6 3.5 6.5 7l-6 6-5-5 4.5-8Z" />
    <path d="M9 15.5 5.5 19M7 12l-2.5 1.5M12 17l-1.5 2.5" />
    <circle cx="14.5" cy="9.5" r="1.4" />
  </Base>
)

export const IconUser = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="8" r="3.6" />
    <path d="M4.5 20c0-3.6 3.3-6 7.5-6s7.5 2.4 7.5 6" />
  </Base>
)

export const IconGear = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M18 6l-1.4 1.4M7.4 16.6 6 18M18 18l-1.4-1.4M7.4 7.4 6 6" />
  </Base>
)

export const IconGlobe = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17" />
  </Base>
)

export const IconMoon = (p: Props) => (
  <Base {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Base>
)

export const IconLock = (p: Props) => (
  <Base {...p}>
    <rect x="4.5" y="10" width="15" height="10.5" rx="2.5" />
    <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
  </Base>
)

export const IconDoc = (p: Props) => (
  <Base {...p}>
    <path d="M6 3.5h7l5 5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1Z" />
    <path d="M13 3.5v5h5M8.5 13h7M8.5 16.5h5" />
  </Base>
)

export const IconShield = (p: Props) => (
  <Base {...p}>
    <path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6l7-2.5Z" />
    <path d="m9 12 2 2 4-4" />
  </Base>
)

export const IconHelp = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9.7 9.5a2.4 2.4 0 1 1 3 2.3v1.4" />
    <path d="M12.7 16.6h-.01" />
  </Base>
)

export const IconMail = (p: Props) => (
  <Base {...p}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
    <path d="m4.5 8 7.5 5 7.5-5" />
  </Base>
)

export const IconPanel = (p: Props) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 3.5v8.5h8.5" />
  </Base>
)

export const IconRequests = (p: Props) => (
  <Base {...p}>
    <path d="M20.5 12.5a8 8 0 0 1-11.6 7.1L4 20.5l1-4.7A8 8 0 1 1 20.5 12.5Z" />
    <path d="M9 11h6M9 14.5h3.5" />
  </Base>
)

export const IconTrash = (p: Props) => (
  <Base {...p}>
    <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5 7.5 20h9l1-13.5" />
    <path d="M10.5 10v6M13.5 10v6" />
  </Base>
)

export const IconChevron = ({ className = 'size-4' }: Props) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m9 5 7 7-7 7" />
  </svg>
)

export const IconBack = ({ className = 'size-5' }: Props) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m15 5-7 7 7 7" />
  </svg>
)

export const IconClose = (p: Props) => (
  <Base {...p}><path d="M6 6l12 12M18 6 6 18" /></Base>
)
export const IconSearch = (p: Props) => (
  <Base {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Base>
)
export const IconCheck = (p: Props) => (
  <Base {...p}><path d="M4.5 12.5 9.5 17.5 19.5 7" /></Base>
)
export const IconPlus = (p: Props) => (
  <Base {...p}><path d="M12 5v14M5 12h14" /></Base>
)
export const IconArrowUp = (p: Props) => (
  <Base {...p}><path d="M12 19V5M6 11l6-6 6 6" /></Base>
)
export const IconPhone = (p: Props) => (
  <Base {...p}><path d="M6.5 3.5h3l1.5 4-2 1.4a12 12 0 0 0 6.1 6.1l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2Z" /></Base>
)
export const IconHome = (p: Props) => (
  <Base {...p}><path d="M3.5 10.5 12 4l8.5 6.5V20h-6v-5.5h-5V20h-6v-9.5Z" /></Base>
)
export const IconUsers = (p: Props) => (
  <Base {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 19.5c0-3.2 2.7-5.2 6-5.2s6 2 6 5.2M16.5 5.2a3 3 0 0 1 0 5.6M18 14.6c1.9.7 3 2.5 3 4.9" /></Base>
)
export const IconHeart = (p: Props) => (
  <Base {...p}><path d="M12 20s-7.5-4.7-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.3 12 20 12 20Z" /></Base>
)
export const IconStar = (p: Props) => (
  <Base {...p}><path d="m12 4 2.500 5.100 5.600.8-4 3.900.9 5.600-5-2.600-5 2.600.9-5.600-4-3.900 5.600-.8L12 4Z" /></Base>
)
export const IconFilter = (p: Props) => (
  <Base {...p}><path d="M4 7h9M18 7h2M4 17h3M12 17h8" /><circle cx="15.5" cy="7" r="2.3" /><circle cx="9.5" cy="17" r="2.3" /></Base>
)
export const IconMore = (p: Props) => (
  <Base {...p}><path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth={2.8} /></Base>
)
export const IconEdit = (p: Props) => (
  <Base {...p}><path d="M4.5 19.5 5.6 15 16 4.6a1.8 1.8 0 0 1 2.6 0l.8.8a1.8 1.8 0 0 1 0 2.6L9 18.4l-4.5 1.1Z" /></Base>
)
export const IconEye = (p: Props) => (
  <Base {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></Base>
)
export const IconEyeOff = (p: Props) => (
  <Base {...p}><path d="M9.5 5.9A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.6M6 7.7A15.600 15.600 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9M4 4l16 16" /></Base>
)
export const IconBoard = (p: Props) => (
  <Base {...p}><rect x="3.500" y="4.500" width="4.800" height="15" rx="1.800" /><rect x="9.800" y="4.500" width="4.800" height="10" rx="1.800" /><rect x="16" y="4.500" width="4.500" height="12.500" rx="1.800" /></Base>
)
export const IconList = (p: Props) => (
  <Base {...p}><path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4.200 6.500h.01M4.200 12h.01M4.200 17.500h.01" /></Base>
)
export const IconSun = (p: Props) => (
  <Base {...p}><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M21 12h-2M5 12H3M18.400 5.600 17 7M7 17l-1.400 1.400M18.400 18.400 17 17M7 7 5.600 5.600" /></Base>
)
export const IconExit = (p: Props) => (
  <Base {...p}><path d="M10 4.500H6.500a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H10M15 8l4 4-4 4M19 12H9.500" /></Base>
)
export const IconShare = (p: Props) => (
  <Base {...p}><path d="M12 15V3.500M8 7.500l4-4 4 4M5 13v5.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V13" /></Base>
)
export const IconNews = (p: Props) => (
  <Base {...p}><path d="M4 10v4h3l8 4.500v-13L7 10H4ZM18 9a4 4 0 0 1 0 6" /></Base>
)
export const IconArrow = (p: Props) => (
  <Base {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Base>
)
export const IconCalendar = (p: Props) => (
  <Base {...p}><rect x="4" y="5.500" width="16" height="14.500" rx="3" /><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" /></Base>
)
