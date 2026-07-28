import { WifiOff, Loader2 } from "@/components/icons";

/**
 * Fullscreen overlay that blocks all interaction when the user has been
 * offline for more than 6 hours. Automatically dismisses when back online.
 */
export default function OfflineLockOverlay({ visible }) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      style={{
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      {/* Dark backdrop */}
      <div className="absolute inset-0 bg-background/80" />

      {/* Center card */}
      <div className="relative z-10 mx-4 flex max-w-sm flex-col items-center rounded-2xl border border-border bg-card p-8 shadow-2xl">
        {/* Glowing icon container */}
        <div
          className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-destructive/15"
          style={{
            boxShadow:
              "0 0 40px hsl(var(--destructive) / 0.2), 0 0 80px hsl(var(--destructive) / 0.1)",
          }}
        >
          <WifiOff className="h-10 w-10 text-destructive" />
        </div>

        {/* Title */}
        <h2 className="mb-2 text-xl font-bold text-foreground">
          Connection Required
        </h2>

        {/* Description */}
        <p className="mb-6 text-center text-sm text-muted-foreground">
          You've been offline for more than 6 hours. Please connect to the
          internet to continue using the system.
        </p>

        {/* Waiting indicator */}
        <div className="flex items-center gap-2 rounded-full bg-muted/50 px-4 py-2">
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">
            Waiting for connection…
          </span>
        </div>

        {/* Subtle pulse ring */}
        <div className="absolute -inset-px rounded-2xl border border-destructive/20 animate-pulse" />
      </div>
    </div>
  );
}
