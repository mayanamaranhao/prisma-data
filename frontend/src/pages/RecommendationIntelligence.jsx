import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, ExternalLink, Link2, Loader2, Search, Sparkles } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Badge, Card, KpiCard } from '../components/ui'
import { scanUrl } from '../services/urlScanner'

const metrics = {
  accessesWithClick: 18420,
  widgetClicks: 24780,
  ordersAfterClick: 1987,
  conversionRate: 10.79,
  gmv: 392450,
  gmvPerClick: 15.84,
}

const trend = [
  { day: '05/06', clicks: 2800, orders: 203, gmv: 41200 },
  { day: '06/06', clicks: 3010, orders: 222, gmv: 43800 },
  { day: '07/06', clicks: 3290, orders: 251, gmv: 48900 },
  { day: '08/06', clicks: 3450, orders: 278, gmv: 52200 },
  { day: '09/06', clicks: 3780, orders: 307, gmv: 58400 },
  { day: '10/06', clicks: 4020, orders: 351, gmv: 72100 },
  { day: '11/06', clicks: 4430, orders: 375, gmv: 75850 },
]

const topItems = Array.from({ length: 25 }, (_, index) => {
  const clicks = 1842 - index * 53
  const orders = Math.max(22, 214 - index * 7)
  const gmv = Math.max(5200, 42800 - index * 1180)

  return {
    rank: index + 1,
    itemId: `SKU-${10291 + index}`,
    name: `Produto recomendado ${index + 1}`,
    clicks,
    orders,
    conversion: (orders / clicks) * 100,
    gmv,
    gmvPerClick: gmv / clicks,
  }
})

export default function RecommendationIntelligence() {
  const [url, setUrl] = useState('')
  const [scanResult, setScanResult] = useState(null)
  const [error, setError] = useState('')
  const [isScanning, setIsScanning] = useState(false)

  const detectedCount = useMemo(
    () => scanResult?.findings.filter((finding) => finding.status === 'detected').length ?? 0,
    [scanResult],
  )

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setScanResult(null)

    try {
      new URL(url)
    } catch {
      setError('Informe uma URL completa, incluindo https://')
      return
    }

    setIsScanning(true)
    try {
      setScanResult(await scanUrl(url))
    } catch {
      setError('Não foi possível executar o diagnóstico agora.')
    } finally {
      setIsScanning(false)
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <p className="eyebrow">AI Products</p>
          <h1>Recommendation Intelligence</h1>
          <p>Diagnóstico de tracking e impacto comercial de widgets de recomendação.</p>
        </div>
        <Badge status="running">dados demonstrativos</Badge>
      </div>

      <Card title="Tracking Readiness Scanner">
        <form onSubmit={handleSubmit} className="scanner-form">
          <div className="scanner-input-wrap">
            <Link2 size={17} />
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://www.sualoja.com/produto/123"
              aria-label="URL da página a ser analisada"
            />
          </div>
          <button className="primary-button" type="submit" disabled={isScanning}>
            {isScanning ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            {isScanning ? 'Analisando' : 'Analisar página'}
          </button>
        </form>
        {error && <div className="form-error"><AlertCircle size={15} /> {error}</div>}
        <p className="helper-text">
          O scanner identifica sinais de instrumentação. Conversão e GMV reais exigem SDK, analytics ou integração com o backend do cliente.
        </p>
      </Card>

      {scanResult && (
        <div className="grid gap-3 xl:grid-cols-[0.38fr_0.62fr]">
          <Card title="Tracking readiness">
            <div className="readiness-score">{scanResult.readinessScore}%</div>
            <div className="progress-track mt-3">
              <div className="progress-fill" style={{ width: `${scanResult.readinessScore}%` }} />
            </div>
            <p className="muted-text mt-3 text-xs">{detectedCount} sinais detectados automaticamente em {scanResult.host}.</p>
            <div className="mt-4 flex items-center gap-2 text-xs accent-text">
              <ExternalLink size={13} /> Resultado de diagnóstico; não representa coleta histórica.
            </div>
          </Card>
          <Card title="Sinais de tracking">
            <div className="grid gap-2 md:grid-cols-2">
              {scanResult.findings.map((finding) => (
                <div key={finding.key} className="finding-card">
                  <div className="flex items-start justify-between gap-3">
                    <strong>{finding.label}</strong>
                    <FindingBadge status={finding.status} />
                  </div>
                  <p>{finding.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {scanResult && (
        <Card title="Plano de instrumentação recomendado">
          <div className="grid gap-2 md:grid-cols-2">
            {scanResult.recommendations.map((recommendation) => (
              <div key={recommendation} className="recommendation-item">
                <CheckCircle2 size={16} />
                <span>{recommendation}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <KpiCard label="Acessos com click" value={metrics.accessesWithClick.toLocaleString('pt-BR')} delta="usuários/sessões com ao menos um clique" />
        <KpiCard label="Clicks no widget" value={metrics.widgetClicks.toLocaleString('pt-BR')} delta="eventos recommendation_click" />
        <KpiCard label="Orders após click" value={metrics.ordersAfterClick.toLocaleString('pt-BR')} delta="janela de atribuição configurável" />
        <KpiCard label="Conversão click → order" value={`${metrics.conversionRate}%`} delta="orders atribuídos / acessos com click" up />
        <KpiCard label="GMV atribuído" value={formatCurrency(metrics.gmv)} delta="receita atribuída ao widget" up />
        <KpiCard label="GMV / click" value={formatCurrency(metrics.gmvPerClick)} delta="GMV atribuído / clicks" up />
      </div>

      <div className="grid gap-3 xl:grid-cols-[0.62fr_0.38fr]">
        <Card title="Evolução de GMV atribuído">
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="gmvFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--info)" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="var(--info)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: 'var(--text-muted)' }} tickLine={false} tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
              <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 8 }} />
              <Area type="monotone" dataKey="gmv" stroke="var(--info)" fill="url(#gmvFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Definições de atribuição">
          <div className="space-y-3 text-xs">
            <Definition label="Janela click → order" value="7 dias" />
            <Definition label="Modelo" value="last recommendation click" />
            <Definition label="Moeda" value="BRL" />
            <Definition label="Deduplicação" value="order_id + item_id" />
            <Definition label="Status" value="demonstrativo" />
          </div>
        </Card>
      </div>

      <Card title="Top 25 itens clicados">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th><th>Item</th><th>Clicks</th><th>Orders</th><th>Conversão</th><th>GMV</th><th>GMV/click</th>
              </tr>
            </thead>
            <tbody>
              {topItems.map((item) => (
                <tr key={item.itemId}>
                  <td>{item.rank}</td>
                  <td><strong>{item.name}</strong><span className="table-subtitle">{item.itemId}</span></td>
                  <td>{item.clicks.toLocaleString('pt-BR')}</td>
                  <td>{item.orders.toLocaleString('pt-BR')}</td>
                  <td>{item.conversion.toFixed(2)}%</td>
                  <td>{formatCurrency(item.gmv)}</td>
                  <td>{formatCurrency(item.gmvPerClick)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Experimentos A/B de recomendação">
        <div className="empty-state">
          <Sparkles size={22} />
          <div>
            <strong>Nenhum experimento conectado</strong>
            <p>Este bloco pertence ao canvas de recomendação e será preenchido após a integração dos eventos por variante.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}

function FindingBadge({ status }) {
  const mapping = {
    detected: { badge: 'ok', label: 'detectado' },
    partial: { badge: 'running', label: 'parcial' },
    missing: { badge: 'failed', label: 'ausente' },
  }
  const value = mapping[status] ?? mapping.missing
  return <Badge status={value.badge}>{value.label}</Badge>
}

function Definition({ label, value }) {
  return (
    <div className="metric-line">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function formatCurrency(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}
