const CrosshairMark = ({ size, ...props }) => (
  <svg
    viewBox="0 0 240 240"
    fill="none"
    width={size}
    height={size}
    {...props}
  >
    <circle cx="120" cy="120" r="76" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.45" />
    <circle cx="120" cy="120" r="50" stroke="hsl(var(--primary))" strokeWidth="1" opacity="0.8" />
    <line x1="120" y1="24" x2="120" y2="52" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <line x1="120" y1="188" x2="120" y2="216" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <line x1="24" y1="120" x2="52" y2="120" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <line x1="188" y1="120" x2="216" y2="120" stroke="hsl(var(--primary))" strokeWidth="1.5" />
    <circle cx="120" cy="120" r="3.5" fill="hsl(var(--primary))" />
    <path d="M12,40 V12 H40" stroke="hsl(var(--foreground))" strokeWidth="1.5" opacity="0.35" />
    <path d="M200,12 H228 V40" stroke="hsl(var(--foreground))" strokeWidth="1.5" opacity="0.35" />
    <path d="M228,200 V228 H200" stroke="hsl(var(--foreground))" strokeWidth="1.5" opacity="0.35" />
    <path d="M40,228 H12 V200" stroke="hsl(var(--foreground))" strokeWidth="1.5" opacity="0.35" />
  </svg>
);
export default CrosshairMark;
