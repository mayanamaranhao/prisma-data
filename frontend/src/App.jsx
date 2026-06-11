import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Shell from './components/layout/Shell'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const DataGovernance = lazy(() => import('./pages/DataGovernance'))
const Models = lazy(() => import('./pages/Models'))
const Monitoring = lazy(() => import('./pages/Monitoring'))
const Overview = lazy(() => import('./pages/Overview'))
const Pipelines = lazy(() => import('./pages/Pipelines'))
const Placeholder = lazy(() => import('./pages/Placeholder'))
const RecommendationIntelligence = lazy(() => import('./pages/RecommendationIntelligence'))

export default function App() {
  return (
    <Shell>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Overview />} />
          <Route path="/governance" element={<DataGovernance />} />
          <Route path="/recommendation" element={<RecommendationIntelligence />} />
          <Route path="/mlops" element={<Dashboard />} />
          <Route path="/pipelines" element={<Pipelines />} />
          <Route path="/pipelines/:name" element={<Pipelines />} />
          <Route path="/models" element={<Models />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/experiments" element={<Placeholder title="Experimentos" />} />
          <Route path="/features" element={<Placeholder title="Ativos e Feature Store" />} />
          <Route path="/alerts" element={<Placeholder title="Alertas" />} />
          <Route path="/integrations" element={<Placeholder title="Integrações" />} />
        </Routes>
      </Suspense>
    </Shell>
  )
}

function PageLoader() {
  return (
    <div className="page-container">
      <div className="card muted-text">Carregando módulo…</div>
    </div>
  )
}
