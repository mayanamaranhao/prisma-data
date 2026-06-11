// src/pages/Dashboard.jsx
import { Link } from 'react-router-dom'
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts'
import { kpis, recentRuns, models, driftFeatures, accuracyHistory } from '../lib/mockData'
import { KpiCard, Card, Badge, PsiBar, Btn } from '../components/ui'
import { Play, Square, ChevronRight } from 'lucide-react'

const STEPS = [
  { id:'fetch-data',       done:true,  running:false },
  { id:'validate-schema',  done:true,  running:false },
  { id:'feat-engineering', done:true,  running:false },
  { id:'train',            done:false, running:true  },
  { id:'evaluate',         done:false, running:false },
]

export default function Dashboard() {
  return (
    <div className="p-5 flex flex-col gap-4 max-w-6xl">

      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
          {new Date().toLocaleDateString('pt-BR', { weekday:'long', day:'numeric', month:'long' })}
        </span>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* Runs + Models */}
      <div className="grid grid-cols-2 gap-3">
        <Card title="Últimas runs">
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
            {recentRuns.map(r => (
              <div key={r.id} className="flex items-center gap-2 py-2 text-xs">
                <Badge status={r.status}>
                  {r.status === 'ok' ? 'ok' : r.status === 'running' ? 'rodando' : 'falha'}
                </Badge>
                <Link to={`/pipelines/${r.pipeline}`}
                  className="flex-1 mono hover:underline truncate"
                  style={{ color: 'var(--text-primary)' }}>
                  {r.pipeline}
                </Link>
                <span style={{ color: 'var(--text-muted)' }}>{r.duration}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Modelos em produção">
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
            {models.map(m => (
              <div key={m.id} className="flex items-center gap-2 py-2 text-xs">
                <span className="flex-1 font-medium" style={{ color: 'var(--text-primary)' }}>{m.name}</span>
                <span className="mono" style={{ color: 'var(--text-muted)' }}>{m.version}</span>
                <Badge status={m.stage}>{m.stage}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Acurácia chart */}
      <Card title="Acurácia em produção — últimos 14 dias">
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={accuracyHistory}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} />
            <YAxis domain={[0.85, 0.96]} tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false}
              tickFormatter={v => v.toFixed(2)} />
            <Tooltip
              contentStyle={{ background: '#151D2E', border: '0.5px solid rgba(255,255,255,0.1)', borderRadius: 8, fontSize: 11 }}
              labelStyle={{ color: '#94A3B8' }}
            />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line type="monotone" dataKey="churn" stroke="#1D9E75" strokeWidth={2} dot={false} name="churn-predictor" />
            <Line type="monotone" dataKey="fraud" stroke="#378ADD" strokeWidth={2} dot={false} name="fraud-detector" />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Drift + Run ativa */}
      <div className="grid grid-cols-2 gap-3">
        <Card title="Data drift por feature (PSI) — churn-predictor">
          <div className="flex flex-col gap-2">
            {driftFeatures.map(d => (
              <div key={d.feature} className="flex items-center gap-3 text-xs">
                <span className="mono w-36 truncate" style={{ color: 'var(--text-primary)' }}>{d.feature}</span>
                <PsiBar psi={d.psi} />
              </div>
            ))}
          </div>
        </Card>

        <Card title="Run em execução — rec-engine-daily">
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Pipeline: rec-engine-retrain · iniciado há 8 min
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center gap-2">
                <div className={`step-node text-xs ${s.done ? 'done' : s.running ? 'running' : ''}`}
                  style={{ minWidth: 'unset', padding: '5px 9px' }}>
                  <span className="mono">{s.id}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <ChevronRight size={12} style={{ color: 'var(--text-dim)' }} />
                )}
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <Link to="/pipelines/rec-engine-daily">
              <Btn>Ver detalhes</Btn>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  )
}
