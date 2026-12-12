import {
  Activity,
  AlertOctagon,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Network,
  ShieldCheck,
  Sliders,
  X,
} from 'lucide-react'
import type { SidebarSection } from '../types/fraud'

interface SidebarProps {
  activeSection: SidebarSection
  onSelectSection: (section: SidebarSection) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  flaggedCount: number
}

const NAV_ITEMS: {
  id: SidebarSection
  label: string
  icon: typeof Activity
  badgeKey?: 'flagged'
}[] = [
  { id: 'live-monitor', label: 'Live Monitor', icon: Activity },
  { id: 'flagged-queue', label: 'Flagged Queue', icon: AlertOctagon, badgeKey: 'flagged' },
  { id: 'model-performance', label: 'Model Performance', icon: Cpu },
  { id: 'rules-thresholds', label: 'Rules & Thresholds', icon: Sliders },
  { id: 'entity-graph', label: 'Entity Graph', icon: Network },
]

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  flaggedCount,
}: SidebarProps) {
  const renderNavContent = (isMobileDrawer: boolean) => {
    const isCompact = collapsed && !isMobileDrawer

    return (
      <div className="flex h-full flex-col bg-[#11141A] border-r border-[#1E232D]">
        {/* Brand Header */}
        <div className="flex h-14 items-center justify-between border-b border-[#1E232D] px-3.5">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1E232D] bg-[#0C0F14] text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold tracking-tight text-[#F3F4F6]">
                  Aegis Radar
                </div>
                <div className="truncate font-mono text-[10px] uppercase tracking-wider text-[#6B7280]">
                  Risk Engine v3.2
                </div>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rounded-md p-1 text-[#9CA3AF] transition-colors duration-150 hover:bg-[#161B23] hover:text-[#F3F4F6]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:flex rounded-md border border-[#1E232D] bg-[#0C0F14] p-1 text-[#9CA3AF] transition-colors duration-150 hover:border-[#2A3140] hover:text-[#F3F4F6]"
            >
              {collapsed ? (
                <ChevronRight className="h-3.5 w-3.5" />
              ) : (
                <ChevronLeft className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-2.5" aria-label="Primary Navigation">
          {!isCompact && (
            <div className="px-2 pb-1.5 pt-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[#6B7280]">
              Operations
            </div>
          )}
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeSection === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id)
                  if (isMobileDrawer) onCloseMobile()
                }}
                title={isCompact ? item.label : undefined}
                className={`group flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[13px] font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#161B23] text-[#F3F4F6] border border-[#2A3140]'
                    : 'border border-transparent text-[#9CA3AF] hover:bg-[#161B23]/60 hover:text-[#F3F4F6]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors duration-150 ${
                      isActive ? 'text-[#38BDF8]' : 'text-[#6B7280] group-hover:text-[#9CA3AF]'
                    }`}
                  />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </span>

                {!isCompact && item.badgeKey === 'flagged' && (
                  <span className="ml-2 rounded-full border border-[#EF4444]/30 bg-[#EF4444]/10 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#EF4444]">
                    {flaggedCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* System Status Footer */}
        <div className="border-t border-[#1E232D] p-3">
          {isCompact ? (
            <div className="flex justify-center" title="Inference cluster nominal">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
            </div>
          ) : (
            <div className="rounded-md border border-[#1E232D] bg-[#0C0F14] p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#9CA3AF]">Scoring Cluster</span>
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#10B981]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  US-EAST-1
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums text-[#6B7280]">
                <span>SLA 99.99%</span>
                <span>24.8k RPS</span>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Desktop Collapsible Sidebar (240px expanded / 68px collapsed) */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-150 ease-out ${
          collapsed ? 'w-[68px]' : 'w-[240px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 transition-opacity duration-150"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-[240px] max-w-[82vw]">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  )
}
