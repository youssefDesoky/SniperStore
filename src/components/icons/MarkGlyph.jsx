const MarkGlyph = ({ size, ...props }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    width={size}
    height={size}
    {...props}
  >
    <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="1.5" opacity="0.9" />
    <circle cx="24" cy="24" r="2.5" fill="currentColor" />
    <path d="M24 3v8M24 37v8M3 24h8M37 24h8" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);
export default MarkGlyph;
