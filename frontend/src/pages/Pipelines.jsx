// src/pages/Pipelines.jsx
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { pipelines, pipelineDetail } from '../lib/mockData'
import { Badge, Card, Btn, KpiCard } from '../components/ui'
import { Play, ChevronRight, ArrowLeft, Download, RefreshCw, Plus } from 'lucide-react'

// ── Lista de pipelines ─────────────────────────────────────────────────────
function PipelineList() {
  const runsChartData = ['seg','ter','qua','qui','sex','sáb','dom'].map(d => ({
    d,
    sucesso: Math.floor(7 + Math.random() * 7),
    falha:   Math.floor(Math.random() * 3),
  }))

  return (
    <div className="p-5 flex flex-col gap-4 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>Pipelines</h1>
        <Btn accent><Plus size={13} /> Novo pipeline</Btn>
      </div>

      <Card title="Runs — últimos 7 dias">
        <ResponsiveContainer width="100%" height={120}>
          <BarChart data={runsChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="d" tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} />
            <YAxis tick={{ fontSize: 10, fill: '#64748B' }} tickLine={false} />
            <Tooltip contentStyle={{ background:'#151D2E', border:'0.5px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:11 }} />
            <Bar dataKey="sucesso" fill="#1D9E75" radius={[3,3,0,0]} />
            <Bar dataKey="falha"   fill="#E24B4A" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Todos os pipelines">
        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
          {pipelines.map(p => (
            <div key={p.id} className="flex items-center gap-3 py-3 text-xs">
              <Badge status={p.status}>
                {p.status === 'ok' ? 'ok' : p.status === 'running' ? 'rodando' : 'falha'}
              </Badge>
              <Link to={`/pipelines/${p.name}`}
                className="flex-1 mono font-medium hover:underline"
                style={{ color: 'var(--text-primary)' }}>
                {p.name}
              </Link>
              <span style={{ color: 'var(--text-muted)' }}>{p.schedule}</span>
              <span style={{ color: 'var(--text-muted)' }}>{p.success}/{p.runs} ok</span>
              <span style={{ color: 'var(--text-muted)' }}>última: {p.lastRun}</span>
              <Link to={`/pipelines/${p.name}`}>
                <Btn>detalhes</Btn>
              </Link>
              <Btn><Play size={12} /></Btn>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

// ── Detalhe de pipeline ───────────────────────────────────────────────────
function PipelineDetail({ name }) {
  const [selectedStep, setSelectedStep] = useState(null)
  const p = pipelineDetail

  // Agrupa steps em waves (colunas do DAG)
  const waves = []
  const placed = new Set()
  const remaining = [...p.steps]

  while (remaining.length > 0) {
    const wave = remaining.filter(s => s.dependsOn.every(d => placed.has(d)))
    if (wave.length === 0) break
    waves.push(wave)
    wave.forEach(s => { placed.add(s.id); remaining.splice(remaining.indexOf(s), 1) })
  }

  const accData = p.runHistory.filter(r => r.acc).map(r => ({
    id: r.id.slice(-5),
    acc: r.acc,
  })).reverse()

  return (
    <div className="p-5 flex flex-col gap-4 max-w-6xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/pipelines"><Btn><ArrowLeft size={13} /> Pipelines</Btn></Link>
        <h1 className="flex-1 text-base font-medium mono" style={{ color: 'var(--text-primary)' }}>{name}</h1>
        <Badge status="ok">ativo</Badge>
        <Btn accent><Play size={13} /> Disparar run</Btn>
      </div>

      {/* Meta chips */}
      <div className="flex flex-wrap gap-2 text-xs">
        {[
          `agendado: ${p.schedule}`,
          `modelo: ${p.model}`,
          `dono: ${p.owner}`,
          `última run: ${p.lastRunDuration}`,
        ].map(m => (
          <span key={m} className="px-2.5 py-1 rounded-full border text-xs"
            style={{ background:'var(--bg-surface)', borderColor:'var(--border)', color:'var(--text-muted)' }}>
            {m}
          </span>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard label="Runs (30d)"      value="47"   />
        <KpiCard label="Taxa de sucesso" value="94%"  up={true} delta="+2pp" />
        <KpiCard label="Duração média"   value="18m"  />
        <KpiCard label="Última run"      value="2min" />
      </div>

      {/* DAG */}
      <Card title={`DAG — ${p.lastRunId} · duração ${p.lastRunDuration}`}>
        <div className="flex items-start gap-1 overflow-x-auto pb-2">
          {waves.map((wave, wi) => (
            <div key={wi} className="flex items-center gap-1">
              {wi > 0 && <ChevronRight size={14} style={{ color:'var(--text-dim)', flexShrink:0 }} />}
              <div className="flex flex-col gap-2">
                {wave.map(s => (
                  <div key={s.id}
                    className={`step-node ${s.status} ${selectedStep === s.id ? 'selected' : ''}`}
                    onClick={() => setSelectedStep(selectedStep === s.id ? null : s.id)}>
                    <span className="mono text-xs font-medium" style={{ color:'var(--text-primary)' }}>{s.id}</span>
                    <span className="text-xs" style={{ color:'var(--text-muted)' }}>{s.image}</span>
                    <span className="mono text-xs" style={{ color:'var(--text-muted)' }}>{s.duration}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {selectedStep && (
          <div className="mt-3">
            <div className="text-xs mb-2" style={{ color:'var(--text-muted)' }}>
              logs — <span className="mono">{selectedStep}</span>
            </div>
            <div className="log-box">
              {(p.logs[selectedStep] || []).map((line, i) => (
                <div key={i} style={{
                  color: line.includes('✓') ? '#5DCAA5'
                       : line.includes('⚠') ? '#EF9F27'
                       : '#64748B'
                }}>{line}</div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Histórico + Acurácia */}
      <div className="grid grid-cols-2 gap-3">
        <Card title="Histórico de runs">
          <div className="flex flex-col divide-y" style={{ borderColor:'var(--border)' }}>
            {p.runHistory.map(r => (
              <div key={r.id} className="flex items-center gap-2 py-2 text-xs">
                <Badge status={r.status}>{r.status === 'ok' ? 'ok' : 'falha'}</Badge>
                <span className="flex-1 mono truncate" style={{ color:'var(--text-muted)' }}>{r.id}</span>
                <span style={{ color:'var(--text-muted)' }}>{r.trigger}</span>
                <span className="mono" style={{ color:'var(--text-muted)' }}>{r.acc?.toFixed(3) ?? '—'}</span>
                <span className="mono" style={{ color:'var(--text-muted)' }}>{r.duration}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Acurácia por run">
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={accData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="id" tick={{ fontSize:9, fill:'#64748B' }} tickLine={false} />
              <YAxis domain={[0.87, 0.90]} tick={{ fontSize:10, fill:'#64748B' }} tickLine={false}
                tickFormatter={v => v.toFixed(3)} />
              <Tooltip contentStyle={{ background:'#151D2E', border:'0.5px solid rgba(255,255,255,0.1)', borderRadius:8, fontSize:11 }} />
              <Line type="monotone" dataKey="acc" stroke="#1D9E75" strokeWidth={2} dot={{ r:3, fill:'#1D9E75' }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Ações */}
      <div className="flex gap-2">
        <Btn><Plus size={13} /> Adicionar step</Btn>
        <Btn><RefreshCw size={13} /> Configurar retry</Btn>
        <Btn><Download size={13} /> Exportar YAML</Btn>
      </div>
    </div>
  )
}

// ── Router interno ────────────────────────────────────────────────────────
export default function Pipelines() {
  const { name } = useParams()
  return name ? <PipelineDetail name={name} /> : <PipelineList />
}
