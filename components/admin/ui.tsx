import Icon from '@/components/Icon'
import { STATUS, PAY_STATUS, REQ_STATUS } from '@/lib/format'

export const Badge = ({ kind, children }: { kind: string; children: React.ReactNode }) => <span className={`badge b-${kind}`}>{children}</span>
export const StatusBadge = ({ s }: { s: string }) => <Badge kind={STATUS[s]?.[1] || 'grey'}>{STATUS[s]?.[0] || s}</Badge>
export const PayBadge = ({ s }: { s: string }) => <Badge kind={PAY_STATUS[s]?.[1] || 'grey'}>{PAY_STATUS[s]?.[0] || s}</Badge>
export const ReqBadge = ({ s }: { s: string }) => <Badge kind={REQ_STATUS[s]?.[1] || 'grey'}>{REQ_STATUS[s]?.[0] || s}</Badge>
export const PAY_ICON: Record<string, string> = { card: 'card', apple_pay: 'card', google_pay: 'card', cod: 'cash', bank: 'bank' }

export function Top({ title, sub, children, q }: { title: string; sub?: string; children?: React.ReactNode; q?: { action: string; value?: string; hidden?: Record<string, string> } }) {
  return (
    <div className="adm-top">
      <div style={{ flex: 1, minWidth: 220 }}>
        <h1>{title}</h1>
        {sub && <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>{sub}</p>}
      </div>
      {q && (
        <form action={q.action} className="search" role="search">
          <Icon name="search" size={17} color="var(--faint)" />
          {Object.entries(q.hidden || {}).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
          <input name="q" defaultValue={q.value} placeholder="Търсене…" aria-label="Търсене" />
        </form>
      )}
      {children}
    </div>
  )
}

export function Kpi({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) {
  return <div className="card kpi" style={{ padding: 20 }}><span className="muted" style={{ fontSize: 13 }}>{label}</span><div className="v">{value}</div>{note && <span className="faint" style={{ fontSize: 12 }}>{note}</span>}</div>
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
  return <span style={{ width: size, height: size, borderRadius: '50%', background: 'var(--dark)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 600, flex: 'none', fontSize: size * .34 }}>{ini}</span>
}

export function Flash({ ok, err }: { ok?: string; err?: string }) {
  if (ok) return <div className="alert alert-ok" style={{ marginBottom: 14 }}>{ok}</div>
  if (err) return <div className="alert alert-err" style={{ marginBottom: 14 }}>{err}</div>
  return null
}
