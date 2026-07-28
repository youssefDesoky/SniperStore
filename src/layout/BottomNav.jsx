import { useLocation, NavLink } from "react-router";
import {
  UtensilsCrossed,
  MonitorPlay,
  Trophy,
  BarChart3,
  UserRound,
} from "@/components/icons";

const tabs = [
  { to: "/tournaments", label: "Tournaments", icon: Trophy },
  { to: "/menu", label: "Menu", icon: UtensilsCrossed },
  { to: "/", label: "Devices", icon: MonitorPlay },
  { to: "/stats", label: "Statistics", icon: BarChart3 },
  { to: "/profile", label: "Profile", icon: UserRound },
];

export default function BottomNav({ isOnline = true }) {
  const { pathname } = useLocation();

  const getIsActive = (to) => {
    if (to === "/") return pathname === "/";
    return pathname === to || pathname.startsWith(to + "/");
  };

  const activeIndex = tabs.findIndex((t) => getIsActive(t.to));
  const activeTab = activeIndex !== -1 ? tabs[activeIndex] : null;
  const ActiveIcon = activeTab?.icon;

  return (
    <>
      {/* Mobile bottom bar */}
      <nav
        id="bottom-bar"
        className="fixed bottom-0 start-0 end-0 z-50 px-3 md:hidden"
        style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      >
        <div className="relative">
          {/* Active icon bubble */}
          <div
            className="pointer-events-none absolute z-10 transition-[left] duration-300 ease-sniper-bounce"
            style={{
              top: "50%",
              left: activeIndex !== -1 ? `${((activeIndex + 0.5) / tabs.length) * 100}%` : "50%",
              transform: "translate(-50%, calc(-50% - 20px))",
              opacity: ActiveIcon ? 1 : 0,
            }}
          >
            <div className="pointer-events-auto flex max-w-[80px] flex-col items-center">
              <div className="rounded-full bg-card p-[3px] shadow-sm">
                <div
                  className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-primary text-primary-foreground"
                  style={{
                    boxShadow:
                      "0 8px 26px -4px hsl(var(--primary) / 0.45), 0 0 0 1px rgba(255,255,255,0.1)",
                  }}
                >
                  {ActiveIcon && <ActiveIcon className="h-[26px] w-[26px]" />}
                </div>
              </div>
              <span className="mt-1 max-w-full truncate text-center text-[10px] font-semibold leading-none text-primary">
                {activeTab?.label}
              </span>
            </div>
          </div>

          {/* Bar */}
          <div className="relative flex h-[62px] items-center overflow-hidden rounded-[18px] border border-border bg-card px-1 shadow-xl">
            {!isOnline && (
              <span className="absolute right-3 top-2 z-20 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </span>
            )}
            {tabs.map(({ to, label, icon: Icon }) => {
              const isActive = getIsActive(to);
              return (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  title={label}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-3 py-2 transition-colors duration-150 ${
                    isActive
                      ? "text-transparent"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="w-full truncate text-center text-[10px] font-medium">
                    {label}
                  </span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Desktop sidebar */}
      <nav
        id="side-bar"
        className="fixed inset-y-0 left-0 z-50 hidden w-20 flex-col items-center border-r border-border bg-card pt-4 pb-4 md:flex"
      >
        <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-lg">
          {ActiveIcon ? <ActiveIcon className="h-5 w-5" /> : "SP"}
        </div>
        <div className="flex flex-1 flex-col items-center gap-1">
          {tabs.map(({ to, label, icon: Icon }) => {
            const isActive = getIsActive(to);
            return (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                title={label}
                className={`flex w-full flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-primary" : ""}`} />
                <span className="truncate text-center text-[10px] leading-tight">
                  {label}
                </span>
              </NavLink>
            );
          })}
        </div>
        {!isOnline && (
          <div className="mt-4 flex flex-col items-center">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
            </span>
            <span className="mt-1 text-[9px] font-bold text-amber-500">
              OFFLINE
            </span>
          </div>
        )}
      </nav>
    </>
  );
}
