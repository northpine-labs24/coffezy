import Link from 'next/link'

/** A setting is shown to customers only once it has been filled in (placeholders look like "[телефон]"). */
export const filled = (v?: string | null) => (v && !v.trim().startsWith('[') ? v.trim() : '')

export default function Info({ crumb, title, accent, lead, draft, children }: { crumb: string; title: string; accent: string; lead?: string; draft?: boolean; children: React.ReactNode }) {
  return (
    <div className="wrap section">
      <div className="info">
        <div className="faint" style={{ fontSize: 13, marginBottom: 20 }}><Link href="/">Начало</Link> / {crumb}</div>
        {draft && <div className="alert alert-err" style={{ marginBottom: 24 }}><strong>Чернова за преглед.</strong> Страницата е скрита от търсачките, докато юрист не провери текста.</div>}
        <h1 className="page-title">{title} <span style={{ color: 'var(--caramel)' }}>{accent}</span></h1>
        {lead && <p className="lead">{lead}</p>}
        {children}
      </div>
    </div>
  )
}
