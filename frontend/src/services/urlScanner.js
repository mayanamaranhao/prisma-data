const API_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '')

function buildMockResult(url) {
  const host = new URL(url).hostname

  return {
    url,
    host,
    scannedAt: new Date().toISOString(),
    mode: 'demonstration',
    readinessScore: 62,
    findings: [
      { key: 'gtm', label: 'Google Tag Manager', status: 'detected', detail: 'Container encontrado na página.' },
      { key: 'ga4', label: 'Google Analytics 4', status: 'detected', detail: 'Sinais de coleta de analytics identificados.' },
      { key: 'widget', label: 'Widget de recomendação', status: 'partial', detail: 'Blocos de produto detectáveis, mas sem contrato de tracking padronizado.' },
      { key: 'productId', label: 'Identificador de item', status: 'partial', detail: 'Alguns elementos expõem SKU ou product_id.' },
      { key: 'clickEvent', label: 'Evento recommendation_click', status: 'missing', detail: 'Evento dedicado não identificado.' },
      { key: 'orderEvent', label: 'Evento order_completed', status: 'missing', detail: 'Não é possível confirmar compra apenas pelo HTML público.' },
      { key: 'gmv', label: 'Valor do pedido/GMV', status: 'missing', detail: 'Exige evento de compra ou integração com analytics/backend.' },
    ],
    recommendations: [
      'Instalar um SDK de tracking ou publicar eventos padronizados no dataLayer.',
      'Enviar widget_id, item_id, position e recommendation_request_id em cada clique.',
      'Enviar order_id, item_id, revenue e currency no evento de compra.',
      'Definir janela de atribuição para click → order antes de calcular conversão e GMV.',
    ],
  }
}

export async function scanUrl(url) {
  const normalizedUrl = new URL(url).toString()

  if (!API_URL) {
    await new Promise((resolve) => window.setTimeout(resolve, 800))
    return buildMockResult(normalizedUrl)
  }

  try {
    const response = await fetch(`${API_URL}/api/v1/scanner/readiness`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: normalizedUrl }),
    })

    if (!response.ok) {
      throw new Error(`Scanner API returned ${response.status}`)
    }

    return await response.json()
  } catch {
    return buildMockResult(normalizedUrl)
  }
}
