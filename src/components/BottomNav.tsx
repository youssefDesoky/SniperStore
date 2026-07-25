import { useLocation, NavLink } from 'react-router';
import {
  UtensilsCrossed,
  MonitorPlay,
  Trophy,
  BarChart3,
  UserRound,
} from '@/components/icons';
import type { LucideIcon } from '@/components/icons';

interface Tab {
  to: string;
  label: string;
  icon: LucideIcon;
}

const tabs: Tab[] = [
  { to: '/', label: 'Menu', icon: UtensilsCrossed },
  { to: '/devices', label: 'Devices', icon: MonitorPlay },
  { to: '/tournaments', label: 'Tournaments', icon: Trophy },
  { to: '/stats', label: 'Statistics', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

const VISIBLE_COUNT = 5;
const SLIDE_EASE = '0.4s cubic-bezier(0.34, 1.56406, 0.64, 1)';

export default function BottomNav() {
  const { pathname } = useLocation();
  const total = tabs.length;

  const getIsActive = (to: string) => {
    if (to === '/') return pathname === '/';
    if (pathname === to) return true;
    if (pathname.startsWith(to + '/')) {
      return !tabs.some((link) => {
        if (link.to === to) return false;
        if (pathname === link.to) return true;
        if (pathname.startsWith(link.to + '/')) {
          return link.to.length > to.length;
        }
        return false;
      });
    }
    return false;
  };

  const activeIndex = tabs.findIndex((l) => getIsActive(l.to));
  const activeLink = activeIndex !== -1 ? tabs[activeIndex] : null;
  const ActiveIcon = activeLink?.icon;

  const getWrappedOffset = (index: number) => {
    if (activeIndex === -1) return index;

    let diff = index - activeIndex;
    const half = Math.floor(total / 2);

    if (diff > half) {
      diff -= total;
    } else if (diff < -Math.floor((total - 1) / 2)) {
      diff += total;
    }

    return diff;
  };

  const itemWidthPercent = 100 / VISIBLE_COUNT;

  return (
    <>
      {/* ── Mobile bottom bar ── */}
      <nav
        id="bottom-bar"
        className="fixed bottom-0 start-0 end-0 z-50 px-3 md:hidden"
        style={{
          paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
        }}
      >
        <div className="relative">
          {/* Active icon bubble */}
          {activeLink && (
            <div
              className="pointer-events-none absolute z-10"
              style={{
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, calc(-50% - 20px))',
              }}
            >
              <div
                key={activeLink.to}
                className="pointer-events-auto flex max-w-[80px] flex-col items-center"
                style={{
                  animation:
                    'bottomBarPop 0.32s cubic-bezier(0.34,1.56406,0.64,1) both',
                }}
              >
                <div className="rounded-full bg-card p-[3px] shadow-sm">
                  <div
                    className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-primary text-primary-foreground"
                    style={{
                      boxShadow:
                        '0 8px 26px -4px hsl(var(--primary) / 0.45), 0 0 0 1px rgba(255,255,255,0.1)',
                    }}
                  >
                    {ActiveIcon && (
                      <ActiveIcon className="h-[26px] w-[26px]" />
                    )}
                  </div>
                </div>
                <span className="mt-1 max-w-full truncate text-center text-[10px] font-semibold leading-none text-primary">
                  {activeLink.label}
                </span>
              </div>
            </div>
          )}

          {/* Bar */}
          <div className="relative flex h-[62px] items-center overflow-hidden rounded-[18px] border border-border bg-card px-1 shadow-xl">
            {activeIndex === -1 ? (
              <div className="flex h-full flex-1 items-center justify-around">
                {tabs.slice(0, VISIBLE_COUNT).map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    title={label}
                    className="flex w-full flex-col items-center gap-1 rounded-xl px-3 py-2 text-muted-foreground transition-colors duration-150 hover:text-foreground"
                  >
                    {Icon && <Icon className="h-5 w-5" />}
                    <span className="w-full truncate text-center text-[10px] font-medium">
                      {label}
                    </span>
                  </NavLink>
                ))}
              </div>
            ) : (
              <div className="relative h-full flex-1">
                {tabs.map(({ to, label, icon: Icon }, index) => {
                  const isActive = getIsActive(to);
                  const offset = getWrappedOffset(index);
                  const isVisible =
                    Math.abs(offset) <= Math.floor(VISIBLE_COUNT / 2) + 1;

                  return (
                    <div
                      key={to}
                      className="absolute top-0 flex h-full items-center justify-center"
                      style={{
                        width: `${itemWidthPercent}%`,
                        left: '50%',
                        transform: `translateX(calc(-50% + ${offset * 100}%))`,
                        transition: `transform ${SLIDE_EASE}, opacity 0.3s`,
                        opacity: isVisible ? 1 : 0,
                        zIndex: isActive ? 0 : 1,
                        pointerEvents: isVisible ? 'auto' : 'none',
                      }}
                    >
                      {!isActive && (
                        <NavLink
                          to={to}
                          end={to === '/'}
                          title={label}
                          className="flex w-full flex-col items-center gap-1 rounded-xl px-3 py-2 text-muted-foreground transition-colors duration-150 hover:text-foreground"
                        >
                          {Icon && <Icon className="h-5 w-5" />}
                          <span className="w-full truncate text-center text-[10px] font-medium">
                            {label}
                          </span>
                        </NavLink>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ── Desktop sidebar ── */}
      <nav
        id="side-bar"
        className="fixed inset-y-0 left-0 z-50 hidden w-20 flex-col items-center border-r border-border bg-card pt-4 pb-4 md:flex"
        style={{
          paddingLeft: 'max(0px, env(safe-area-inset-left))',
          paddingRight: 'max(0px, env(safe-area-inset-right))',
        }}
      >
        <div className="mb-6 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold text-lg">
          {ActiveIcon ? <ActiveIcon className="h-5 w-5" /> : 'SP'}
        </div>

        <div className="flex flex-1 flex-col items-center gap-1">
          {tabs.map(({ to, label, icon: Icon }) => {
            const isActive = getIsActive(to);
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                title={label}
                className={`flex w-full flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-primary' : ''}`} />
                <span className="truncate text-center text-[10px] leading-tight">
                  {label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <style>{`
        @keyframes bottomBarPop {
          from { opacity: 0; transform: translateY(8px) scale(0.7); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </>
  );
}
