import { Activity, BookOpenCheck, DatabaseZap, ShieldAlert, UserCheck } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Card, KpiCard } from '../components/ui'

const qualityDimensions = [
  { label: 'Completude', value: 98.1 },
  { label: 'Precisão', value: 95.2 },
  { label: 'Atualidade', value: 91.3 },
  { label: 'Consistência', value: 94.0 },
  { label: 'Confiabilidade', value: 88.7 },
]

const availability = [
  { day: '01/06', value: 99.4 },
  { day: '03/06', value: 99.8 },
  { day: '05/06', value: 99.6 },
  { day: '07/06', value: 99.9 },
  { day: '09/06', value: 99.5 },
  { day: '11/06', value: 99.7 },
]

const incidents = [
  { type: 'Auditoria de acesso', domain: 'Customer 360', severity: 'failed', status: 'Aberto' },
  { type: 'Freshness fora do SLA', domain: 'Finance Gold', severity: 'running', status: 'Investigando' },
  { type: 'Schema drift', domain: 'Orders Bronze', severity: 'ok', status: 'Resolvido' },
]

export default function DataGovernance() {
  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">Data Office</p>
          <h1>Governança de Dados</h1>
          <p>Qualidade, disponibilidade, responsabilidade, conformidade e valor de uso dos dados.</p>
        </div>
        <Badge status="staging">staging</Badge>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Data Quality Score" value="93.4" delta="+1.8 no mês" up />
        <KpiCard label="Disponibilidade" value="99.7%" delta="últimas 24h" up />
        <KpiCard label="Conformidade" value="96.8%" delta="LGPD + padrões" up />
        <KpiCard label="Incidentes (30d)" value="9" delta="2 abertos" up={false} />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.1fr_0.9fr]">
        <Card title="Pontuação de qualidade dos dados">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <div className="score-value">93.4</div>
              <p className="muted-text">Pontuação consolidada de ativos críticos</p>
            </div>
            <Badge status="ok">saudável</Badge>
          </div>
          <div className="space-y-3">
            {qualityDimensions.map((dimension) => (
              <div key={dimension.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="muted-text">{dimension.label}</span>
                  <strong>{dimension.value.toFixed(1)}%</strong>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${dimension.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Disponibilidade de ativos críticos">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={availability}>
              <defs>
                <linearGradient id="availabilityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} />
              <YAxis domain={[98.8, 100]} tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Area type="monotone" dataKey="value" stroke="var(--accent)" fill="url(#availabilityFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
        <GovernanceCard Icon={UserCheck} title="Ownership e stewardship" value="94%" description="81 de 87 ativos críticos possuem owner definido." status="6 pendentes" />
        <GovernanceCard Icon={DatabaseZap} title="Utilização e adoção" value="72%" description="245 ativos acessados por 12 áreas no período." status="+8% no mês" />
        <GovernanceCard Icon={BookOpenCheck} title="Treinamento" value="91%" description="Funcionários-alvo com treinamento concluído." status="12 vencidos" />
        <GovernanceCard Icon={Activity} title="Atividades de gestão" value="428" description="Validações, correções e anotações em 30 dias." status="38 stewards" />
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.1fr_0.9fr]">
        <Card title="Incidentes de dados">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Incidente</th><th>Domínio</th><th>Severidade</th><th>Status</th></tr>
              </thead>
              <tbody>
                {incidents.map((incident) => (
                  <tr key={`${incident.type}-${incident.domain}`}>
                    <td>{incident.type}</td>
                    <td>{incident.domain}</td>
                    <td><Badge status={incident.severity}>{incident.severity === 'failed' ? 'crítico' : incident.severity === 'running' ? 'atenção' : 'baixo'}</Badge></td>
                    <td>{incident.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Conformidade com padrões">
          <div className="space-y-3">
            <ComplianceItem label="Classificação LGPD" value="100%" status="ok" />
            <ComplianceItem label="PII catalogada" value="98%" status="ok" />
            <ComplianceItem label="Política de retenção" value="97%" status="ok" />
            <ComplianceItem label="Auditoria de acesso" value="92%" status="warn" />
            <ComplianceItem label="Padrões de schema" value="95%" status="ok" />
          </div>
        </Card>
      </div>
    </div>
  )
}

function GovernanceCard({ Icon, title, value, description, status }) {
  return (
    <div className="governance-card">
      <div className="module-icon"><Icon size={18} /></div>
      <div className="mt-4 text-sm font-medium">{title}</div>
      <div className="mt-2 text-2xl font-semibold mono">{value}</div>
      <p className="muted-text mt-2 text-xs">{description}</p>
      <div className="mt-3 text-xs accent-text">{status}</div>
    </div>
  )
}

function ComplianceItem({ label, value, status }) {
  return (
    <div className="metric-line rounded-lg border p-3" style={{ borderColor: 'var(--border)' }}>
      <div className="flex items-center gap-2">
        <ShieldAlert size={15} className="accent-text" />
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <strong>{value}</strong>
        <Badge status={status}>{status === 'ok' ? 'ok' : 'atenção'}</Badge>
      </div>
    </div>
  )
}
