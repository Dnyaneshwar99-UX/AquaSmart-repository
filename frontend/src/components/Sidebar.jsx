import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Database,
  Droplets,
  FileSpreadsheet,
  GitBranch,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  X,
} from 'lucide-react'
import { formatScenarioLabel } from '../utils/formatters'

const NAV_GROUPS = [
  {
    title: 'OPERATIONS',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'network', label: 'Water Network Map', icon: MapIcon, tag: '3D', tagTone: 'cyan' },
      { id: 'pipeline', label: 'Pipeline Structure', icon: Layers },
      { id: 'monitoring', label: 'Flow & Pressure', icon: Activity },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { id: 'forecast', label: 'AI Demand Forecast', icon: BrainCircuit, tag: 'ML', tagTone: 'blue' },
      { id: 'alerts', label: 'Leakage & Alerts', icon: AlertTriangle, showAlerts: true },
      { id: 'allocation', label: 'Smart Allocation', icon: GitBranch },
    ],
  },
  {
    title: 'ASSETS & SYSTEM',
    items: [
      { id: 'reservoirs', label: 'Reservoirs & Tanks', icon: Database },
      { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
]

const TAG_STYLES = {
  cyan: {
    default: 'border-cyan-400/20 bg-cyan-950/50 text-cyan-300/90',
    active: 'border-cyan-300/35 bg-cyan-400/15 text-cyan-200',
  },
  blue: {
    default: 'border-blue-400/20 bg-blue-950/50 text-blue-300/90',
    active: 'border-blue-300/35 bg-blue-400/15 text-blue-200',
  },
}

export default function Sidebar({
  activePage,
  onSelectPage,
  alertCount = 0,
  mode = 'live',
  backendOnline = false,
  scenario = 'normal',
  mobileOpen,
  onCloseMobile,
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const searchInputRef = useRef(null)

  useEffect(() => {
    const onKeyDown = (e) => {
      if (collapsed) return
      const tag = e.target?.tagName?.toLowerCase()
      const isEditable =
        tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable
      if (e.key === '/' && !isEditable && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === 'Escape' && document.activeElement === searchInputRef.current) {
        setQuery('')
        searchInputRef.current?.blur()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [collapsed])

  const handleSelect = (id) => {
    onSelectPage(id)
    onCloseMobile?.()
  }

  const isLive = mode === 'live' && backendOnline

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return NAV_GROUPS
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          group.title.toLowerCase().includes(q) ||
          (item.tag && item.tag.toLowerCase().includes(q))
      ),
    })).filter((group) => group.items.length > 0)
  }, [query])

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/65 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Primary navigation"
        className={`sidebar-surface fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-800/80 text-slate-200 shadow-[1px_0_0_rgba(148,163,184,0.06),8px_0_28px_-12px_rgba(2,6,23,0.6)] transition-[width,transform] duration-200 ease-out lg:static lg:translate-x-0 ${
          collapsed ? 'lg:w-[72px]' : 'w-[264px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Header / Branding */}
        <div
          className={`flex h-[70px] shrink-0 items-center border-b border-slate-800/75 ${
            collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-4'
          }`}
        >
          <button
            type="button"
            onClick={() => handleSelect('overview')}
            className="group flex min-w-0 items-center gap-3 text-left focus:outline-none"
            title="AquaSmart — Overview"
          >
            <div className="sidebar-logo-glow flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/90 via-blue-600/95 to-indigo-700/95 text-white transition-transform duration-150 group-hover:scale-[1.03]">
              <Droplets className="h-[18px] w-[18px]" strokeWidth={2.15} />
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[16px] font-semibold tracking-[-0.025em] text-slate-50">
                    AquaSmart
                  </span>
                  <span className="inline-flex shrink-0 items-center rounded border border-sky-400/20 bg-slate-900/75 px-1.5 py-[1px] font-mono text-[9px] font-medium uppercase tracking-[0.06em] text-sky-300/90">
                    OS
                  </span>
                </div>
                <p className="truncate text-[11px] font-normal tracking-[0.01em] text-slate-400/90">
                  Butibori Nagar Parishad
                </p>
              </div>
            )}
          </button>

          {!collapsed && (
            <>
              <button
                type="button"
                onClick={() => {
                  setCollapsed(true)
                  setQuery('')
                }}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors duration-150 hover:border-slate-700/80 hover:bg-slate-800/70 hover:text-slate-100 lg:flex"
              >
                <PanelLeftClose className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-slate-800/70 hover:text-white lg:hidden"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </>
          )}
        </div>

        {/* Expand control when collapsed */}
        {collapsed && (
          <div className="hidden justify-center border-b border-slate-800/60 py-2.5 lg:flex">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors duration-150 hover:border-slate-700/80 hover:bg-slate-800/70 hover:text-sky-300"
            >
              <PanelLeftOpen className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* Search Bar */}
        {!collapsed && (
          <div className="shrink-0 px-3.5 pt-3.5 pb-1">
            <div className="group relative flex items-center">
              <Search
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500 transition-colors duration-150 group-focus-within:text-cyan-400"
                strokeWidth={1.9}
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to module..."
                aria-label="Jump to module"
                className="h-9 w-full rounded-xl border border-slate-800/90 bg-slate-900/55 pr-8 pl-9 text-[12.5px] font-normal text-slate-100 placeholder-slate-400/70 backdrop-blur-xs transition-all duration-150 hover:border-slate-700/90 focus:border-cyan-500/55 focus:bg-slate-900/80 focus:shadow-[0_0_0_3px_rgba(6,182,212,0.12)] focus:outline-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 flex h-4 w-4 items-center justify-center rounded text-slate-400 transition-colors hover:text-slate-100"
                >
                  <X className="h-3 w-3" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 rounded border border-slate-700/70 bg-slate-900/90 px-1.5 py-[1px] font-mono text-[9.5px] text-slate-400">
                  /
                </kbd>
              )}
            </div>
          </div>
        )}

        {/* Navigation Sections */}
        <nav
          className={`sidebar-scroll flex-1 px-2.5 py-3.5 ${
            collapsed ? 'overflow-visible' : 'overflow-x-hidden overflow-y-auto'
          }`}
        >
          {filteredGroups.length === 0 ? (
            <div className="px-3 py-6 text-center">
              <p className="text-[12px] font-medium text-slate-400">No matching modules</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-1.5 text-[11px] font-medium text-sky-400 hover:text-sky-300"
              >
                Clear search
              </button>
            </div>
          ) : (
            filteredGroups.map((group, groupIdx) => (
              <div
                key={group.title}
                className={
                  groupIdx > 0
                    ? collapsed
                      ? 'mt-3 border-t border-slate-800/75 pt-3'
                      : 'mt-4 border-t border-slate-800/70 pt-4'
                    : ''
                }
              >
                {!collapsed && (
                  <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400/70">
                    {group.title}
                  </p>
                )}

                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const active = activePage === item.id
                    const tagStyle = item.tagTone ? TAG_STYLES[item.tagTone] : TAG_STYLES.cyan

                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(item.id)}
                          aria-current={active ? 'page' : undefined}
                          title={collapsed ? item.label : undefined}
                          className={`group relative flex w-full items-center rounded-[10px] transition-all duration-150 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/50 ${
                            collapsed
                              ? 'justify-center px-2 py-2.5'
                              : 'justify-between gap-2 px-3 py-2.5'
                          } ${
                            active
                              ? 'sidebar-nav-active text-slate-50'
                              : 'text-slate-400 hover:bg-blue-500/[0.08] hover:text-slate-100'
                          }`}
                        >
                          {/* Active cyan indicator rail */}
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute top-2 bottom-2 left-0 w-[2.5px] rounded-r-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.65)]"
                            />
                          )}

                          <span
                            className={`flex items-center ${collapsed ? '' : 'min-w-0 gap-3'}`}
                          >
                            <Icon
                              strokeWidth={active ? 2 : 1.75}
                              className={`h-[17px] w-[17px] shrink-0 transition-colors duration-150 ${
                                active
                                  ? 'text-cyan-300'
                                  : 'text-slate-400/80 group-hover:text-sky-300'
                              }`}
                            />
                            {!collapsed && (
                              <span
                                className={`truncate text-[13px] leading-snug tracking-[-0.01em] ${
                                  active ? 'font-semibold text-white' : 'font-medium'
                                }`}
                              >
                                {item.label}
                              </span>
                            )}
                          </span>

                          {/* Badges & alert counters */}
                          {!collapsed && (
                            <span className="flex shrink-0 items-center gap-1.5">
                              {item.tag && (
                                <span
                                  className={`inline-flex items-center rounded-md border px-1.5 py-[1px] font-mono text-[9.5px] font-semibold uppercase tracking-[0.05em] transition-colors duration-150 ${
                                    active ? tagStyle.active : tagStyle.default
                                  }`}
                                >
                                  {item.tag}
                                </span>
                              )}
                              {item.showAlerts && alertCount > 0 && (
                                <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-red-400/30 bg-red-500/20 px-1.5 font-mono text-[10px] font-semibold tabular-nums text-red-300">
                                  {alertCount}
                                </span>
                              )}
                            </span>
                          )}

                          {/* Collapsed alert indicator */}
                          {collapsed && item.showAlerts && alertCount > 0 && (
                            <span
                              aria-label={`${alertCount} active alerts`}
                              className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-red-400 ring-2 ring-[#07111f]"
                            />
                          )}

                          {/* Collapsed hover tooltip */}
                          {collapsed && (
                            <span
                              role="tooltip"
                              className="pointer-events-none invisible absolute left-[calc(100%+10px)] z-50 flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-700/90 bg-[#0b1829]/95 px-2.5 py-1.5 text-[12px] font-medium text-slate-100 opacity-0 shadow-xl backdrop-blur-md transition-all duration-150 group-hover:visible group-hover:opacity-100"
                            >
                              <span>{item.label}</span>
                              {item.tag && (
                                <span
                                  className={`rounded border px-1 py-[1px] font-mono text-[9px] font-semibold ${tagStyle.default}`}
                                >
                                  {item.tag}
                                </span>
                              )}
                              {item.showAlerts && alertCount > 0 && (
                                <span className="rounded-full border border-red-400/30 bg-red-500/20 px-1.5 font-mono text-[9.5px] font-semibold text-red-300">
                                  {alertCount}
                                </span>
                              )}
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))
          )}
        </nav>

        {/* Bottom Status Footer */}
        <div className="shrink-0 border-t border-slate-800/75 p-3">
          {!collapsed ? (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-slate-800/80 bg-slate-900/45 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isLive
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]'
                          : 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                      }`}
                    />
                    <span className="truncate text-[11.5px] font-medium text-slate-200">
                      {isLive ? 'API Live' : 'Local Sim'}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md border border-slate-700/70 bg-slate-800/70 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-cyan-300/90">
                    {formatScenarioLabel(scenario)}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5 border-t border-slate-800/75 pt-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700/80 bg-slate-800/80 text-[10px] font-semibold text-sky-300">
                    BN
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] font-medium text-slate-200">
                      Command Desk
                    </p>
                    <p className="truncate text-[10px] text-slate-400/85">
                      Municipal Water Ops
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between px-1 font-mono text-[9.5px] tracking-[0.06em] text-slate-500">
                <span>LIVE DATA · Z1–Z5</span>
                <span className="text-amber-400/80">PROTOTYPE</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-center py-1">
              <div
                className="relative flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-800/70 text-[10px] font-semibold text-sky-300"
                title={`Command Desk · ${isLive ? 'API Live' : 'Local Sim'} (${formatScenarioLabel(scenario)})`}
              >
                BN
                <span
                  className={`absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#050c17] ${
                    isLive ? 'bg-emerald-400' : 'bg-sky-400'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
