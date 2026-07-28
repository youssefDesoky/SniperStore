import { WifiOff } from "@/components/icons";

/**
 * A persistent amber banner shown at the top of the main content area when offline.
 * Includes a pulsing dot and "You're offline" text.
 * Slides in/out with a smooth CSS transition.
 */
export default function OfflineBanner({ visible }) {
  return (
    <div
      className="overflow-hidden transition-all duration-500 ease-out"
      style={{
        maxHeight: visible ? "60px" : "0px",
        opacity: visible ? 1 : 0,
        marginBottom: visible ? "12px" : "0px",
      }}
    >
      <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2.5 backdrop-blur-sm">
        {/* Pulsing dot */}
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
        </span>

        <WifiOff className="h-4 w-4 shrink-0 text-amber-500" />

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-amber-500">
            You're offline
          </p>
          <p className="text-[10px] leading-tight text-amber-500/70">
            Working from cached data. Some features may be limited.
          </p>
        </div>
      </div>
    </div>
  );
}
