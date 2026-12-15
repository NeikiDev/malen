import type { ReactNode } from 'react'

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const PenIcon = () => (
  <Icon>
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" />
    <path d="M14.5 6.5l3 3" />
  </Icon>
)

export const EraserIcon = () => (
  <Icon>
    <path d="M13 4.5l6.5 6.5-7.5 7.5H7.5L4 15a1.4 1.4 0 0 1 0-2z" />
    <path d="M8 9.5l6.5 6.5" />
    <path d="M12 18.5h8" />
  </Icon>
)

export const TextIcon = () => (
  <Icon>
    <path d="M5 6.5V4.5h14v2" />
    <path d="M12 4.5v15" />
    <path d="M9 19.5h6" />
  </Icon>
)

export const UndoIcon = () => (
  <Icon>
    <path d="M4 9h10a5 5 0 0 1 0 10H9" />
    <path d="M8 5L4 9l4 4" />
  </Icon>
)

export const RedoIcon = () => (
  <Icon>
    <path d="M20 9H10a5 5 0 0 0 0 10h5" />
    <path d="M16 5l4 4-4 4" />
  </Icon>
)

export const TrashIcon = () => (
  <Icon>
    <path d="M5 7h14" />
    <path d="M10 7V4.5h4V7" />
    <path d="M7 7l.8 12.5h8.4L17 7" />
  </Icon>
)

export const SunIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
  </Icon>
)

export const MoonIcon = () => (
  <Icon>
    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
  </Icon>
)

export const AreaIcon = () => (
  <Icon>
    <rect x="4" y="4" width="16" height="16" rx="2" strokeDasharray="3 3.4" />
  </Icon>
)

export const ArrowIcon = () => (
  <Icon>
    <path d="M5 19L19 5" />
    <path d="M10 5h9v9" />
  </Icon>
)

export const RectIcon = () => (
  <Icon>
    <rect x="4" y="6" width="16" height="12" rx="1.5" />
  </Icon>
)

export const ImageIcon = () => (
  <Icon>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" />
  </Icon>
)

export const PlusIcon = () => (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)

export const MinusIcon = () => (
  <Icon>
    <path d="M5 12h14" />
  </Icon>
)
