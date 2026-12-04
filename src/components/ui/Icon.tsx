/** Line icons drawn for GRAFT: 1.6 stroke, round caps, no fill. */
export type IconName =
  | "patients"
  | "invite"
  | "brand"
  | "content"
  | "reports"
  | "phone"
  | "flag"
  | "camera"
  | "check"
  | "x"
  | "chevron-left"
  | "chevron-right"
  | "whatsapp"
  | "download"
  | "lock"
  | "search"
  | "star"
  | "copy"
  | "info";

const PATHS: Record<IconName, React.ReactNode> = {
  patients: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5" />
      <path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.3c1.6.6 2.6 2.1 3 4.7" />
    </>
  ),
  invite: (
    <>
      <path d="M4 6.5h16v11H4z" />
      <path d="M4.5 7l7.5 6 7.5-6" />
    </>
  ),
  brand: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="9" cy="9.5" r="1.2" />
      <circle cx="14.5" cy="8.5" r="1.2" />
      <path d="M12 20.5c-1.5 0-2-1.2-1.4-2.3.7-1.3-.2-2.7-1.7-2.7H7" />
    </>
  ),
  content: (
    <>
      <path d="M6 4h9l3 3v13H6z" />
      <path d="M9 10h6M9 13.5h6M9 17h4" />
    </>
  ),
  reports: (
    <>
      <path d="M4 20h16" />
      <path d="M7 16v-4M12 16V8M17 16v-6" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="2.5" />
      <path d="M11 17.5h2" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 4.5h10l-2 3.5 2 3.5H6" />
    </>
  ),
  camera: (
    <>
      <path d="M3.5 8h3.5l1.5-2.5h7L17 8h3.5v11h-17z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  "chevron-left": <path d="M14.5 5.5L8 12l6.5 6.5" />,
  "chevron-right": <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  whatsapp: <path d="M4.5 19.5l1.2-4.2a8 8 0 1 1 3 3z" />,
  download: (
    <>
      <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" />
      <path d="M5 19.5h14" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M15.5 15.5L20 20" />
    </>
  ),
  star: <path d="M12 4.5l2.3 4.8 5.2.7-3.8 3.6.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7z" />,
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.8v.4" />
    </>
  ),
};

export function Icon({ name, size = 20, className, label }: { name: IconName; size?: number; className?: string; label?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {PATHS[name]}
    </svg>
  );
}
