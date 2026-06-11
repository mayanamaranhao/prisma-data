import { NavLink } from 'react-router-dom'
import {
  Activity,
  Bell,
  Box,
  Database,
  GitBranch,
  LayoutDashboard,
  Moon,
  Plug,
  ShieldCheck,
  Sparkles,
  Sun,
  Table2,
} from 'lucide-react'
import { PLATFORM } from '../../config/platform'
import { useTheme } from '../../context/ThemeContext'
import { services } from '../../lib/mockData'
import { ServiceChip } from '../ui'

const NAV = [
  { section: 'Visão geral' },
  { to: '/', label: 'Ecossistema', Icon: LayoutDashboard },
  { section: 'Dados' },
  { to: '/governance', label: 'Governança', Icon: ShieldCheck },
  { to: '/recommendation', label: 'Recommendation Intelligence', Icon: Sparkles },
  { to: '/features', label: 'Ativos e Features', Icon: Database },
  { section: 'MLOps' },
  { to: '/mlops', label: 'Visão MLOps', Icon: Activity },
  { to: '/pipelines', label: 'Pipelines', Icon: GitBranch },
  { to: '/models', label: 'Model Registry', Icon: Box },
  { to: '/experiments', label: 'Experimentos', Icon: Table2 },
  { section: 'Plataforma' },
  { to: '/monitoring', label: 'Monitoramento', Icon: Activity },
  { to: '/alerts', label: 'Alertas', Icon: Bell },
  { to: '/integrations', label: 'Integrações', Icon: Plug },
]

export default function Shell({ children }) {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-row">
            <div className="brand-mark">{PLATFORM.shortName}</div>
            <div className="min-w-0">
              <div className="brand-name">{PLATFORM.name}</div>
              <div className="brand-tagline">{PLATFORM.tagline}</div>
            </div>
          </div>
          <div className="workspace-card">
            <span>Workspace</span>
            <strong>{PLATFORM.workspace}</strong>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map((item, index) => (
            item.section ? (
              <div key={`${item.section}-${index}`} className="nav-section">{item.section}</div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
              >
                <item.Icon size={15} />
                <span>{item.label}</span>
              </NavLink>
            )
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label="Alternar tema">
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            <span>{theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'}</span>
          </button>

          <div className="service-section">
            <div className="service-title">Serviços</div>
            <div className="flex flex-col gap-1.5">
              {services.map((service, index) => (
                <ServiceChip key={service.name} name={service.name} status={service.status} delay={index * 0.4} />
              ))}
            </div>
          </div>
        </div>
      </aside>

      <main className="app-content">{children}</main>
    </div>
  )
}
