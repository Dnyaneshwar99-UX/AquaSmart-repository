import { useState } from 'react'

export default function KpiCard({
  title,
  value,
  unit,
  subtitle,
  icon: Icon,
  trend,
  accent = 'blue',
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })

  const accentMap = {
    blue: {
      icon: 'from-blue-500 to-cyan-500 text-white shadow-blue-500/30',
      bar: 'from-blue-500 via-cyan-400 to-transparent',
      trend: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    },
    cyan: {
      icon: 'from-cyan-500 to-sky-500 text-white shadow-cyan-500/30',
      bar: 'from-cyan-500 via-sky-400 to-transparent',
      trend: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
    },
    emerald: {
      icon: 'from-emerald-500 to-teal-500 text-white shadow-emerald-500/30',
      bar: 'from-emerald-500 via-teal-400 to-transparent',
      trend: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    },
    amber: {
      icon: 'from-amber-500 to-orange-500 text-white shadow-amber-500/30',
      bar: 'from-amber-500 via-orange-400 to-transparent',
      trend: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    },
    red: {
      icon: 'from-red-500 to-rose-500 text-white shadow-red-500/30',
      bar: 'from-red-500 via-rose-400 to-transparent',
      trend: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
    },
  }

  const theme = accentMap[accent] || accentMap.blue

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
      active: true,
    })
  }

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })
  }

  return (
    <div style={{ perspective: '900px' }}>
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-2px)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
        }}
        className="card-3d-shell group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm hover:border-blue-300/70 hover:shadow-xl hover:shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-500/40 dark:hover:shadow-black/40"
      >
        {/* Top gradient accent beam */}
        <div className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.bar}`} />

        {/* Subtle 3D specular glare following cursor */}
        {tilt.active && (
          <div
            className="pointer-events-none absolute inset-0 opacity-60 transition-opacity duration-200 dark:opacity-25"
            style={{
              background: `radial-gradient(circle 160px at ${tilt.gx}% ${tilt.gy}%, rgba(56,189,248,0.18), transparent 70%)`,
            }}
          />
        )}

        <div className="card-3d-inner relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {title}
            </p>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {value}
              </span>
              {unit && (
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {unit}
                </span>
              )}
            </div>
          </div>

          {Icon && (
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg transition-transform duration-200 group-hover:scale-105 ${theme.icon}`}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>

        {(subtitle || trend) && (
          <div className="relative mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800/80">
            <span className="truncate text-slate-500 dark:text-slate-400">{subtitle}</span>
            {trend && (
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide ${theme.trend}`}>
                {trend}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
