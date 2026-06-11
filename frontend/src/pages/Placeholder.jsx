// src/pages/Placeholder.jsx
export default function Placeholder({ title }) {
  return (
    <div className="p-5 flex flex-col items-center justify-center min-h-64 gap-3">
      <h1 className="text-base font-medium" style={{ color: 'var(--text-primary)' }}>{title}</h1>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        Em construção — conecte à API do backend para ativar esta seção.
      </p>
    </div>
  )
}
