// src/pages/Monitoring.jsx
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from 'recharts'
import { driftFeatures, latencyHistory } from '../lib/mockData'
import { Card, KpiCard, Badge, PsiBar, Btn } from '../components/ui'
import { Slack, RefreshCw } from 'lucide-react'

const ALERTS = [
  { id:'a1', type:'drift',       severity:'failed',  model:'churn-predictor v3.1.0', msg:'Data drift — last_purchase (PSI=0.31)' },
  { id:'a2', type:'performance', severity:'running', model:'nlp-sentiment v1.2.0',   msg:'Acurácia abaixo de 0.85 (atual: 0.83)' },
]

const PSI_COLOR = v => v > 0.20 ? '#E24B4A' : v > 0.10 ? '#EF9F27' : '#1D9E75'

export default function Monitoring() {
  return (
    <div className="p-5 flex flex-col gap-4 max-w-6xl">
      <h1 className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>Monitoramento</h1>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard label="Latência p99"      value="183ms" delta="↓ 12ms" up={true}  />
        <KpiCard label="Requisições/min"   value="2.4k"  delta="estável" up={null} />
        <KpiCard label="Features em drift" value="1"     delta="⚠ last_purchase" up={false} />
        <KpiCard label="Alertas críticos"  value="2"     delta="↑ 1 novo" up={false} />
      </div>

      {/* Latência */}
      <Card title="Latência p99 — últimas 24h (ms)">
        <ResponsiveContainer width="100%" height={130}>
          <LineChart data={latencyHistory}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="hour" tick={{ fontSize:10, fill:'#64748B' }} tickLine={false} interval={3} />
            <YAxis domain={[0, 400]} tick={{ fontSize:10, fill:'#64748B' }} tickLine={false} />
            <Tooltip contentStyle={{ background:'#151D2E', border:'0.5px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:11 }} />
            <Line type="monotone" dataKey="p99" stroke="#378ADD" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* PSI + Alertas */}
      <div className="grid grid-cols-2 gap-3">
        <Card title="PSI por feature — churn-predictor v3.1.0">
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={driftFeatures} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
              <XAxis type="number" domain={[0, 0.5]} tick={{ fontSize:10, fill:'#64748B' }} tickLine={false}
                tickFormatter={v => v.toFixed(2)} />
              <YAxis type="category" dataKey="feature" tick={{ fontSize:10, fill:'#64748B', fontFamily:'JetBrains Mono' }}
                tickLine={false} width={110} />
              <Tooltip contentStyle={{ background:'#151D2E', border:'0.5px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:11 }} />
              <Bar dataKey="psi" radius={[0,3,3,0]}>
                {driftFeatures.map(d => (
                  <Cell key={d.feature} fill={PSI_COLOR(d.psi)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-3 mt-2 text-xs" style={{ color:'var(--text-muted)' }}>
            <span><span style={{ color:'#1D9E75' }}>●</span> estável (&lt;0.10)</span>
            <span><span style={{ color:'#EF9F27' }}>●</span> monitorar (0.10–0.20)</span>
            <span><span style={{ color:'#E24B4A' }}>●</span> drift (&gt;0.20)</span>
          </div>
        </Card>

        <Card title="Alertas abertos">
          <div className="flex flex-col gap-3">
            {ALERTS.map(a => (
              <div key={a.id} className="flex items-start gap-3 p-3 rounded-lg border"
                style={{ borderColor:'var(--border)', background:'var(--bg-surface)' }}>
                <div className="flex-1">
                  <div className="text-xs font-medium mb-0.5" style={{ color:'var(--text-primary)' }}>{a.msg}</div>
                  <div className="text-xs" style={{ color:'var(--text-muted)' }}>{a.model}</div>
                </div>
                <Badge status={a.severity}>{a.severity === 'failed' ? 'crítico' : 'aviso'}</Badge>
              </div>
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <Btn><RefreshCw size={13} /> como resolver</Btn>
            <Btn><Slack size={13} /> → Slack</Btn>
          </div>
        </Card>
      </div>
    </div>
  )
}
