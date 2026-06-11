import { Link } from 'react-router-dom'
import { ArrowRight, Database, GitBranch, LineChart, ShieldCheck, Sparkles } from 'lucide-react'
import { Card, KpiCard } from '../components/ui'

const capabilities = [
  {
    title: 'Governança de Dados',
    description: 'Qualidade, disponibilidade, ownership, conformidade, adoção e incidentes.',
    to: '/governance',
    Icon: ShieldCheck,
  },
  {
    title: 'Recommendation Intelligence',
    description: 'Tracking readiness, cliques, conversão, GMV, itens e experimentos.',
    to: '/recommendation',
    Icon: Sparkles,
  },
  {
    title: 'MLOps',
    description: 'Pipelines, modelos, drift, monitoramento e ciclo operacional de machine learning.',
    to: '/mlops',
    Icon: GitBranch,
  },
  {
    title: 'Ativos de Dados',
    description: 'Visão consolidada de datasets, fontes, consumidores e criticidade.',
    to: '/features',
    Icon: Database,
  },
]

export default function Overview() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Visão executiva</p>
          <h1>Ecossistema de dados</h1>
          <p>Governança, inteligência de recomendação e operação de modelos em um único workspace.</p>
        </div>
        <span className="context-pill">FinBank · Data Office</span>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Ativos críticos" value="87" delta="94% com owner" up />
        <KpiCard label="Data Quality Score" value="93.4" delta="+1.8 no mês" up />
        <KpiCard label="GMV atribuído" value="R$ 392 mil" delta="dados demonstrativos" />
        <KpiCard label="Incidentes abertos" value="2" delta="0 críticos" up />
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {capabilities.map(({ title, description, to, Icon }) => (
          <Link key={title} to={to} className="module-card">
            <div className="module-icon"><Icon size={19} /></div>
            <div className="flex-1">
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
            <ArrowRight size={17} />
          </Link>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Qualidade e governança">
          <div className="metric-list">
            <MetricLine label="Completude" value="98.1%" />
            <MetricLine label="Atualidade" value="91.3%" />
            <MetricLine label="Conformidade" value="96.8%" />
          </div>
        </Card>
        <Card title="Inteligência de recomendação">
          <div className="metric-list">
            <MetricLine label="Acessos com clique" value="18.420" />
            <MetricLine label="Conversão click → order" value="10.79%" />
            <MetricLine label="GMV / click" value="R$ 15,84" />
          </div>
        </Card>
        <Card title="Operação de modelos">
          <div className="metric-list">
            <MetricLine label="Modelos em produção" value="8" />
            <MetricLine label="Runs com sucesso" value="94%" />
            <MetricLine label="Alertas de drift" value="2" />
          </div>
        </Card>
      </div>
    </div>
  )
}

function MetricLine({ label, value }) {
  return (
    <div className="metric-line">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
