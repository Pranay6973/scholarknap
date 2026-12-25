import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, X } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: string | number;
  active?: boolean;
  onClick: () => void;
}

export interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

interface AppShellSidebarProps {
  groups: SidebarNavGroup[];
  onLogoClick: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SIDEBAR_KEY = 'scholarknap_sidebar_v1';

function readInitialExpanded(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'expanded';
  } catch {
    return false;
  }
}

export function AppShellSidebar({
  groups,
  onLogoClick,
  mobileOpen,
  onCloseMobile,
}: AppShellSidebarProps) {
  const [expanded, setExpanded] = useState<boolean>(readInitialExpanded);

  useEffect(() => {
    document.documentElement.dataset.sidebar = expanded ? 'expanded' : 'collapsed';
    try {
      localStorage.setItem(SIDEBAR_KEY, expanded ? 'expanded' : 'collapsed');
    } catch {
      // Ignore storage errors
    }
  }, [expanded]);

  return (
    <>
      {/* Desktop Fixed Collapsible Sidebar (64px <-> 240px) */}
      <aside
        data-catalog-sidebar="true"
        aria-label="Workspace sidebar"
        className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-[var(--ui-sidebar-w)] flex-col border-r border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)] transition-[width] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width] select-none"
      >
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          className="absolute top-[calc(50%-20px)] -right-3 z-50 inline-flex h-10 w-6 items-center justify-center rounded-[3px] border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-muted)] shadow-md hover:border-[var(--ui-ink)] hover:bg-[var(--ui-surface-2)] hover:text-[var(--ui-ink)] transition-colors duration-150 cursor-pointer"
        >
          <ChevronLeft
            className={`h-3.5 w-3.5 transition-transform duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              expanded ? 'rotate-0' : 'rotate-180'
            }`}
          />
        </button>

        {/* Brand Header */}
        <div className="h-16 md:h-20 shrink-0 ui-divider-b px-3 flex items-center overflow-hidden">
          <button
            type="button"
            onClick={onLogoClick}
            aria-label="ScholarKnap Home"
            className="flex h-10 w-full items-center overflow-hidden cursor-pointer"
          >
            <span className="flex h-10 w-[38px] shrink-0 items-center justify-center">
              <BrandLogo size={24} showText={false} />
            </span>
            <span
              className={`flex-1 min-w-0 pl-2 font-mono text-[15px] font-semibold tracking-tight text-[var(--ui-ink)] whitespace-nowrap transition-opacity duration-150 text-left ${
                expanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              ScholarKnap<span className="opacity-55 font-normal">.io</span>
            </span>
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-5">
          {groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="relative h-6 flex items-center overflow-hidden">
                <span
                  className={`px-2.5 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)] whitespace-nowrap transition-opacity duration-150 ${
                    expanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  {group.label}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute left-[9px] w-5 border-t border-dashed border-[var(--ui-border)] transition-opacity duration-150 ${
                    expanded ? 'opacity-0' : 'opacity-100'
                  }`}
                />
              </div>

              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  title={!expanded ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex h-10 w-full items-center overflow-hidden transition-colors font-mono text-xs cursor-pointer ${
                    item.active
                      ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-medium'
                      : 'text-[var(--ui-muted)] hover:bg-[var(--ui-surface)] hover:text-[var(--ui-ink)]'
                  }`}
                >
                  <span className="flex h-10 w-[38px] shrink-0 items-center justify-center">
                    {item.icon}
                  </span>
                  <span
                    className={`flex flex-1 min-w-0 items-center justify-between pr-2.5 pl-1 whitespace-nowrap transition-opacity duration-150 ${
                      expanded ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                          item.active
                            ? 'bg-black/15 text-[var(--ui-btn-fg)]'
                            : 'bg-[var(--ui-surface-2)] text-[var(--ui-muted)]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-dashed border-[var(--ui-border)] bg-[var(--ui-bg)]"
          >
            <div className="h-16 shrink-0 ui-divider-b px-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  onLogoClick();
                  onCloseMobile();
                }}
                className="cursor-pointer"
              >
                <BrandLogo size={24} />
              </button>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center ui-dashed bg-[var(--ui-surface)] text-[var(--ui-ink)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {groups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="px-2.5 pb-1 font-mono text-[10px] uppercase tracking-wider text-[var(--ui-faint)]">
                    {group.label}
                  </div>
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.onClick();
                        onCloseMobile();
                      }}
                      className={`flex h-10 w-full items-center justify-between px-2.5 font-mono text-xs transition-colors cursor-pointer ${
                        item.active
                          ? 'bg-[var(--ui-btn-bg)] text-[var(--ui-btn-fg)] font-medium'
                          : 'text-[var(--ui-muted)] hover:bg-[var(--ui-surface)] hover:text-[var(--ui-ink)]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        {item.icon}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="px-1.5 py-0.5 text-[10px] leading-none tabular-nums bg-[var(--ui-surface-2)] text-[var(--ui-muted)]">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </>
  );
}
