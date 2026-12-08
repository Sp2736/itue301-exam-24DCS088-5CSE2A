/**
 * BrandMark — MediSlot site icon rendered cleanly at crisp nav and auth sizes
 * Owner: Design | Used by: Nav.jsx, LoginPage.jsx
 */
export default function BrandMark({ size = 28 }) {
  return (
    <img
      src="/icon-192.png"
      alt=""
      width={size}
      height={size}
      className="brand-mark"
    />
  );
}
