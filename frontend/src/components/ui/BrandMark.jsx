/**
 * BrandMark — Tactile clinical cross mark built from rounded teal segments
 * Owner: Design | Used by: Nav.jsx, LoginPage.jsx
 */
export default function BrandMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="12" y="3" width="8" height="26" rx="4" fill="var(--color-primary-face)" />
      <rect x="3" y="12" width="26" height="8" rx="4" fill="var(--color-primary)" />
    </svg>
  );
}
