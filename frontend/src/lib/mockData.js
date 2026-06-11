// src/lib/mockData.js
// Substitua por chamadas reais à API: const API = import.meta.env.VITE_API_URL

export const kpis = [
  { label: 'Runs hoje',      value: '47',  delta: '+12 vs ontem', up: true  },
  { label: 'Taxa de sucesso',value: '94%', delta: '+2pp',         up: true  },
  { label: 'Modelos em prod',value: '8',   delta: 'estável',      up: null  },
  { label: 'Alertas abertos',value: '2',   delta: '↑ 1 novo',    up: false },
]

export const recentRuns = [
  { id: 'run-20250611-0201', pipeline: 'churn-train-v4',    status: 'ok',      trigger: 'schedule', duration: '17m 42s', acc: 0.891 },
  { id: 'run-20250611-0118', pipeline: 'rec-engine-daily',  status: 'running', trigger: 'schedule', duration: '8m …',   acc: null  },
  { id: 'run-20250610-2310', pipeline: 'fraud-retrain',     status: 'ok',      trigger: 'webhook',  duration: '31m 05s',acc: 0.934 },
  { id: 'run-20250610-1402', pipeline: 'nlp-sentiment-v2',  status: 'failed',  trigger: 'manual',   duration: '4m 02s', acc: null  },
  { id: 'run-20250610-0201', pipeline: 'pricing-model',     status: 'ok',      trigger: 'schedule', duration: '2h 15m', acc: 0.812 },
]

export const models = [
  { id:'m1', name:'churn-predictor',  version:'v3.1.0', stage:'production', framework:'sklearn',      accuracy:0.891, f1:0.873, pipeline:'churn-train-v4'   },
  { id:'m2', name:'fraud-detector',   version:'v2.4.1', stage:'production', framework:'pytorch',      accuracy:0.934, f1:0.911, pipeline:'fraud-retrain'    },
  { id:'m3', name:'rec-engine',       version:'v1.8.0', stage:'production', framework:'tensorflow',   accuracy:0.851, f1:0.833, pipeline:'rec-engine-daily' },
  { id:'m4', name:'nlp-sentiment',    version:'v1.2.0', stage:'staging',    framework:'transformers', accuracy:0.881, f1:0.862, pipeline:'nlp-sentiment-v2' },
  { id:'m5', name:'pricing-model',    version:'v0.9.1', stage:'none',       framework:'sklearn',      accuracy:0.812, f1:0.798, pipeline:'pricing-model'    },
]

export const pipelines = [
  { id:'p1', name:'churn-train-v4',   schedule:'diário 02:00', runs:47, success:44, lastRun:'2 min',    status:'ok'      },
  { id:'p2', name:'rec-engine-daily', schedule:'diário 01:00', runs:30, success:28, lastRun:'rodando',  status:'running' },
  { id:'p3', name:'fraud-retrain',    schedule:'semanal seg',  runs:5,  success:5,  lastRun:'31 min',   status:'ok'      },
  { id:'p4', name:'nlp-sentiment-v2', schedule:'manual',       runs:3,  success:2,  lastRun:'1h 02m',   status:'failed'  },
  { id:'p5', name:'pricing-model',    schedule:'diário 03:00', runs:7,  success:7,  lastRun:'2h 15m',   status:'ok'      },
]

export const driftFeatures = [
  { feature:'age',             psi:0.04 },
  { feature:'income',          psi:0.09 },
  { feature:'tenure_months',   psi:0.18 },
  { feature:'last_purchase',   psi:0.31 },
  { feature:'product_category',psi:0.07 },
]

export const accuracyHistory = Array.from({ length: 14 }, (_, i) => ({
  date: new Date(Date.now() - (13 - i) * 86400000).toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' }),
  churn:  +(0.87 + Math.random() * 0.03).toFixed(3),
  fraud:  +(0.91 + Math.random() * 0.03).toFixed(3),
}))

export const latencyHistory = Array.from({ length: 24 }, (_, i) => ({
  hour: `${i}h`,
  p99:  i >= 14 && i <= 15 ? 300 + Math.floor(Math.random()*30) : 130 + Math.floor(Math.random()*70),
}))

export const services = [
  { name:'API Gateway',  status:'ok'   },
  { name:'DAG Worker',   status:'ok'   },
  { name:'Drift Worker', status:'warn' },
  { name:'Redis',        status:'ok'   },
]

export const pipelineDetail = {
  id: 'p1',
  name: 'churn-train-v4',
  schedule: 'diário 02:00 BRT',
  owner: 'squad-growth',
  model: 'churn-predictor',
  lastRunId: 'run-20250611-0201',
  lastRunDuration: '17m 42s',
  steps: [
    { id:'fetch-data',      image:'python:3.11', duration:'1m 12s', status:'done', dependsOn:[] },
    { id:'validate-schema', image:'python:3.11', duration:'0m 28s', status:'done', dependsOn:['fetch-data'] },
    { id:'feat-engineering',image:'python:3.11', duration:'3m 05s', status:'done', dependsOn:['validate-schema'] },
    { id:'pii-check',       image:'python:3.11', duration:'0m 41s', status:'done', dependsOn:['validate-schema'] },
    { id:'train',           image:'sklearn:1.4', duration:'9m 18s', status:'done', dependsOn:['feat-engineering','pii-check'] },
    { id:'evaluate',        image:'python:3.11', duration:'1m 44s', status:'done', dependsOn:['train'] },
    { id:'register-model',  image:'mlflow:2.13', duration:'1m 14s', status:'done', dependsOn:['evaluate'] },
  ],
  logs: {
    'fetch-data':       ['[02:00:01] Iniciando fetch-data','[02:00:14] 1.2M registros carregados (342 MB)','[02:01:13] ✓ concluído em 1m 12s'],
    'validate-schema':  ['[02:01:14] Validando schema — 47 colunas','[02:01:28] ⚠ 3 registros com tenure_months nulo','[02:01:42] ✓ OK — 0 erros críticos'],
    'feat-engineering': ['[02:01:43] Calculando 18 features derivadas','[02:04:48] ✓ concluído — 18 features geradas'],
    'pii-check':        ['[02:01:43] Verificando campos PII — LGPD','[02:02:05] CPF mascarado em 1.2M registros','[02:02:24] ✓ OK — nenhum dado sensível exposto'],
    'train':            ['[02:04:50] GradientBoosting — n_estimators=300','[02:08:22] Epoch 100 — val_acc: 0.861','[02:14:08] ✓ val_acc: 0.891'],
    'evaluate':         ['[02:14:10] Holdout 240k registros','[02:15:18] accuracy: 0.891 | f1: 0.873 | auc: 0.934','[02:15:54] ✓ aprovado'],
    'register-model':   ['[02:15:55] Registrando no MLflow Model Registry','[02:16:40] churn-predictor v3.1.0 registrado','[02:17:09] ✓ stage=None → staging solicitado'],
  },
  runHistory: [
    { id:'run-20250611-0201', status:'ok',   trigger:'schedule', duration:'17m 42s', acc:0.891 },
    { id:'run-20250610-0201', status:'ok',   trigger:'schedule', duration:'18m 11s', acc:0.887 },
    { id:'run-20250609-0201', status:'ok',   trigger:'schedule', duration:'17m 58s', acc:0.889 },
    { id:'run-20250608-0201', status:'failed',trigger:'schedule',duration:'4m 02s',  acc:null  },
    { id:'run-20250607-0201', status:'ok',   trigger:'webhook',  duration:'19m 03s', acc:0.884 },
    { id:'run-20250606-0201', status:'ok',   trigger:'schedule', duration:'18m 29s', acc:0.882 },
  ],
}
