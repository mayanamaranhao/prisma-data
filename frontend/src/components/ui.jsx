// src/components/ui.jsx
import { clsx } from 'clsx'

export function Badge({ status, children }) {
  const cls = {
    ok:       'badge-ok',
    running:  'badge-running',
    failed:   'badge-failed',
    staging:  'badge-staging',
    production:'badge-prod',
    none:     'badge-none',
    prod:     'badge-prod',
    warn:     'badge-running',
  }[status] || 'badge-none'
  return <span className={`badge ${cls}`}>{children}</span>
}

export function Btn({ onClick, accent, children, className }) {
  return (
    <button
      onClick={onClick}
      className={clsx('btn', accent && 'btn-accent', className)}
    >
      {children}
    </button>
  )
}

export function KpiCard({ label, value, delta, up }) {
  const deltaColor = up === true ? 'text-emerald-400' : up === false ? 'text-red-400' : 'text-slate-500'
  return (
    <div className="kpi-card">
      <div className="text-xs text-slate-500 mb-1">{label}</div>
      <div className="text-2xl font-medium mono">{value}</div>
      {delta && <div className={`text-xs mt-1 ${deltaColor}`}>{delta}</div>}
    </div>
  )
}

export function Card({ title, children, className }) {
  return (
    <div className={clsx('card', className)}>
      {title && <div className="card-title">{title}</div>}
      {children}
    </div>
  )
}

export function PulseDot({ status, delay = 0 }) {
  const color = status === 'ok' ? 'green' : status === 'warn' ? 'amber' : 'red'
  return (
    <span
      className={`pulse-dot ${color}`}
      style={{ animationDelay: `${delay}s` }}
    />
  )
}

export function ServiceChip({ name, status, delay = 0 }) {
  return (
    <div className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border"
      style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
      <PulseDot status={status} delay={delay} />
      {name}
    </div>
  )
}

export function PsiBar({ psi }) {
  const color = psi > 0.20 ? '#E24B4A' : psi > 0.10 ? '#EF9F27' : '#1D9E75'
  const width = `${Math.min(psi / 0.4 * 100, 100).toFixed(0)}%`
  const status = psi > 0.20 ? 'failed' : psi > 0.10 ? 'running' : null
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-1.5 rounded-full" style={{ background: 'var(--bg-hover)' }}>
        <div className="h-1.5 rounded-full" style={{ width, background: color }} />
      </div>
      <span className="mono text-xs" style={{ color: 'var(--text-muted)', minWidth: 32 }}>
        {psi.toFixed(2)}
      </span>
      {status && <Badge status={status}>{psi > 0.20 ? 'drift' : 'monit.'}</Badge>}
    </div>
  )
}
