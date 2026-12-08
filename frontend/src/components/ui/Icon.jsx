/**
 * Icon — Lightweight inline outline SVG glyphs matching one consistent stroke weight
 * Owner: Design | Used by: Nav, Toast, EmptyState, ErrorState, AppointmentCard, Inputs
 */
const SHAPES = {
  book: <path d="M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />,
  'my-appointments': <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2m-6 7h6m-6 4h4" />,
  doctor: <path d="M6 4v5a4 4 0 0 0 8 0V4M10 13v3a4 4 0 0 0 8 0v-2m0 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />,
  admin: <path d="M4 7h8m4 0h4M14 5v4M4 12h4m4 0h8M10 10v4M4 17h10m4 0h2M16 15v4" />,
  bell: <path d="M18 15H6c1.2-1.5 1.8-3.4 1.8-5.5a4.2 4.2 0 1 1 8.4 0c0 2.1.6 4 1.8 5.5Zm-8 4a2 2 0 0 0 4 0" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  clock: <path d="M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  video: <path d="M15 9l5-3v12l-5-3v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v2Z" />,
  check: <path d="M5 12l5 5L19 7" />,
  alert: <path d="M12 8v5m0 3.5v.5M10.3 4.3 3.2 17a1.8 1.8 0 0 0 1.6 2.7h14.4a1.8 1.8 0 0 0 1.6-2.7L13.7 4.3a1.9 1.9 0 0 0-3.4 0Z" />,
  info: <path d="M12 16v-4m0-4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />,
  empty: <path d="M4 13h4l2 3h4l2-3h4M5 6h14a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z" />,
  logout: <path d="M10 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4m5-4 4-3-4-3m4 3H9" />,
};

export default function Icon({ name, size = 18 }) {
  const path = SHAPES[name] || SHAPES.info;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {path}
    </svg>
  );
}
