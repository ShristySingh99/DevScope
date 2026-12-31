export default function BrandMark({ size = 30 }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M18 25v-7h7M39 18h7v7M46 39v7h-7M25 46h-7v-7"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
      />
      <circle cx="32" cy="32" r="7" stroke="currentColor" strokeWidth="4" />
      <path d="M32 20v5M32 39v5M20 32h5M39 32h5" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
