// src/pages/Models.jsx
import { models } from '../lib/mockData'
import { Badge, Card, Btn } from '../components/ui'
import { Plus, GitMerge, RotateCcw, Network } from 'lucide-react'

export default function Models() {
  return (
    <div className="p-5 flex flex-col gap-4 max-w-6xl">
      <div className="flex items-center justify-between">
        <h1 className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>Model Registry</h1>
        <Btn accent><Plus size={13} /> Registrar versão</Btn>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {models.map(m => (
          <Card key={m.id}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{m.name}</span>
              <Badge status={m.stage}>{m.stage}</Badge>
            </div>

            <div className="mono text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              {m.version} · {m.framework} · pipeline: {m.pipeline}
            </div>

            <div className="flex gap-5 mb-4">
              <div>
                <div className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>accuracy</div>
                <div className="mono text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
                  {m.accuracy.toFixed(3)}
                </div>
              </div>
              <div>
                <div className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>f1-score</div>
                <div className="mono text-lg font-medium" style={{ color: 'var(--text-primary)' }}>
                  {m.f1.toFixed(3)}
                </div>
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              <Btn><Network size={13} /> lineage</Btn>
              {m.stage === 'staging' && (
                <Btn accent><GitMerge size={13} /> → produção</Btn>
              )}
              <Btn><RotateCcw size={13} /> rollback</Btn>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
