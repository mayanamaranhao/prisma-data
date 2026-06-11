# Alterações — Prisma Data

## Rebranding

- Plataforma renomeada para **Prisma Data**.
- Tagline: **Dados em todas as suas nuances**.
- Nome centralizado em `src/config/platform.js` para troca futura.

## Tema

- Tema claro e escuro.
- Preferência persistida em `localStorage`.
- Primeiro acesso respeita o tema do sistema operacional.

## Governança de Dados

- Data Quality Score.
- Completude, precisão, atualidade, consistência e confiabilidade.
- Disponibilidade de ativos críticos.
- Incidentes de dados.
- Ownership e stewardship.
- Utilização e adoção.
- Treinamento e conscientização.
- Atividades de gestão.
- Conformidade LGPD e padrões.
- Remoção de A/B tests e Model Registry do canvas de governança.

## Recommendation Intelligence

- Campo para URL da página.
- Tracking Readiness Scanner.
- Sinais de GTM, GA4, widget, product ID, click, order e GMV.
- Plano de instrumentação recomendado.
- Acessos com click.
- Clicks no widget.
- Orders após click.
- Conversão click → order.
- GMV atribuído.
- GMV/click.
- Evolução de GMV.
- Top 25 itens clicados.
- Área separada para A/B tests de recomendação.

## Arquitetura

- Páginas carregadas com `React.lazy` para reduzir o bundle inicial.
- Scanner preparado para usar `POST /api/v1/scanner/readiness` quando `VITE_API_URL` estiver configurada.
- Sem backend configurado, o scanner usa resposta demonstrativa e deixa isso explícito na interface.
