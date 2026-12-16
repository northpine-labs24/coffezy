import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { money, date, PAY, DELIVERY } from '@/lib/format'
import { Avatar, Badge, Kpi, StatusBadge, PAY_ICON } from '@/components/admin/ui'
import { MessageBox } from '@/components/admin/OrderParts'
import Icon from '@/components/Icon'
import { saveCustomer } from '../actions'

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser('customers')
  const id = Number((await params).id)
  if (!Number.isInteger(id)) notFound()
  const [c] = await sql`select * from customers where id = ${id}`
  if (!c) notFound()
  const orders = await sql`select o.*, (select string_agg(name || ' ×' || qty, ', ') from order_items where order_id = o.id) as items from orders o where customer_id = ${id} order by created_at desc`
  const addresses = await sql`select * from addresses where customer_id = ${id} order by used_count desc, last_used_at desc`
  const fav = await sql`select oi.name, oi.product_id, sum(oi.qty)::int as q from order_items oi join orders o on o.id = oi.order_id where o.customer_id = ${id} group by oi.name, oi.product_id order by q desc limit 4`
  const msgs = await sql`select e.text, e.created_at, o.number from order_events e join orders o on o.id = e.order_id where o.customer_id = ${id} and e.kind = 'message' order by e.created_at desc limit 5`
  const requests = await sql`select number, status, created_at from wholesale_requests where customer_id = ${id} order by created_at desc`
  const ok = orders.filter(o => !['cancelled', 'returned'].includes(o.status))
  const spent = ok.reduce((s, o) => s + Number(o.total), 0)
  const pays = Object.entries(orders.reduce<Record<string, number>>((m, o) => { m[o.payment_method] = (m[o.payment_method] || 0) + 1; return m }, {}))
  const byStatus = Object.entries(orders.reduce<Record<string, number>>((m, o) => { m[o.status] = (m[o.status] || 0) + 1; return m }, {}))
  const STAT: Record<string, string> = { new: 'нови', processing: 'в обработка', shipped: 'изпратени', delivered: 'доставени', returned: 'върнати', cancelled: 'отказани' }
  let rhythm = ''
  if (orders.length >= 2) {
    const first = new Date(orders[orders.length - 1].created_at).getTime(), last = new Date(orders[0].created_at).getTime()
    rhythm = `поръчва средно на ~${Math.max(1, Math.round((last - first) / 864e5 / (orders.length - 1)))} дни`
  }
  const name = c.company || c.name
  return (
    <>
      <div className="faint" style={{ fontSize: 13, marginBottom: 6 }}><Link href={`/admin/customers?type=${c.type}`}>Клиенти</Link> / {name}</div>
      <div className="row" style={{ marginBottom: 18, flexWrap: 'wrap', gap: 16 }}>
        <Avatar name={name} size={60} />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 30, color: 'var(--dark)', letterSpacing: '-.02em' }}>{name}</h1>
            {orders.length > 1 && <Badge kind="green">Редовен клиент</Badge>}
            <Badge kind={c.type === 'business' ? 'dark' : 'grey'}>{c.type === 'business' ? 'Бизнес' : 'Дребно'}</Badge>
            {c.newsletter && <Badge kind="grey">Абонат</Badge>}
          </div>
          <span className="muted" style={{ fontSize: 14 }}>{c.type === 'business' ? `ЕИК ${c.eik}${c.eik_verified ? ' ✓' : ''} · ${c.name} · ` : ''}{c.email}{c.phone ? ` · ${c.phone}` : ''} · клиент от {date(c.created_at)}</span>
        </div>
        {c.phone && <a className="chip" href={`tel:${c.phone}`}><Icon name="phone" size={15} />Обади се</a>}
        <a className="chip" href={`mailto:${c.email}`}><Icon name="mail" size={15} />Пиши</a>
      </div>
      <div className="kpis" style={{ marginBottom: 16 }}>
        <Kpi label="Поръчки" value={orders.length} note={byStatus.map(([s, n]) => `${n} ${STAT[s]}`).join(', ')} />
        <Kpi label="Похарчено общо" value={money(spent)} />
        <Kpi label="Средна поръчка" value={money(ok.length ? spent / ok.length : 0)} />
        <Kpi label="Последна поръчка" value={orders[0] ? date(orders[0].created_at) : '—'} note={rhythm} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.7fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="tbl">
          <div style={{ padding: '16px 16px 4px' }} className="card-title">Всички поръчки · {orders.length}</div>
          <table>
            <thead><tr><th>№</th><th>Дата</th><th>Продукти</th><th>Плащане</th><th>Доставка</th><th>Сума</th><th>Статус</th></tr></thead>
            <tbody>
              {orders.length === 0 && <tr><td colSpan={7} className="muted" style={{ padding: 24 }}>Все още няма поръчки.</td></tr>}
              {orders.map(o => (
                <tr key={o.id} className="click">
                  <td><Link className="rowlink" href={`/admin/orders/${o.id}`}><strong>№ {o.number}</strong></Link></td>
                  <td className="muted">{date(o.created_at)}</td>
                  <td style={{ fontSize: 13 }}>{o.items}</td>
                  <td><span className="row" style={{ gap: 6, fontSize: 13 }}><Icon name={PAY_ICON[o.payment_method]} size={14} color="var(--muted2)" />{PAY[o.payment_method]}</span></td>
                  <td style={{ fontSize: 13 }}>{DELIVERY[o.delivery_method]}</td>
                  <td>{money(o.total)}</td><td><StatusBadge s={o.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-title">Адреси</div>
            {addresses.length === 0 && <p className="muted" style={{ fontSize: 14, margin: 0 }}>Няма запазени адреси.</p>}
            <div className="stack" style={{ gap: 8 }}>
              {addresses.map((a, i) => (
                <div key={a.id} style={{ border: `1px solid ${i === 0 ? 'var(--dark)' : 'var(--line2)'}`, borderRadius: 16, padding: '12px 14px' }}>
                  <div className="between"><strong className="row" style={{ gap: 6, fontSize: 14 }}><Icon name={a.kind === 'address' ? 'pin' : 'truck'} size={15} color="var(--caramel)" />{DELIVERY[a.kind]}</strong>{i === 0 && <Badge kind="green">най-използван</Badge>}</div>
                  <span className="muted" style={{ display: 'block', fontSize: 13, marginTop: 4 }}>{a.city}, {a.line}</span>
                  <span className="faint" style={{ fontSize: 12 }}>използван {a.used_count} {a.used_count === 1 ? 'път' : 'пъти'}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-title">Най-често купува</div>
            {fav.length === 0 && <p className="muted" style={{ fontSize: 14, margin: 0 }}>—</p>}
            {fav.map(f => <div key={f.name} className="between" style={{ padding: '6px 0', fontSize: 14 }}><strong>{f.name}</strong><span className="muted">×{f.q}</span></div>)}
            {pays.length > 0 && <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Плащания: {pays.map(([m, n]) => `${PAY[m]} ×${n}`).join(', ')}</p>}
          </div>
          <div className="card stack" style={{ gap: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Съобщения от клиента</div>
            {msgs.length === 0 && <p className="muted" style={{ fontSize: 14, margin: 0 }}>Няма съобщения.</p>}
            {msgs.map((m, i) => <MessageBox key={i} title={`Поръчка № ${m.number}`} text={m.text} when={date(m.created_at)} />)}
            {requests.length > 0 && <p className="muted" style={{ fontSize: 13, margin: 0 }}>Заявки на едро: {requests.map(r => `№ ${r.number}`).join(', ')}</p>}
          </div>
          <form action={saveCustomer} className="card stack" style={{ gap: 10 }}>
            <div className="card-title" style={{ margin: 0 }}>Вътрешна бележка</div>
            <input type="hidden" name="id" value={c.id} />
            {c.type === 'business' && <label className="label">Ценова група<input className="input" name="price_group" defaultValue={c.price_group} maxLength={60} /></label>}
            <textarea className="textarea" name="internal_note" defaultValue={c.internal_note || ''} maxLength={2000} placeholder="Вижда се само от екипа…" />
            <button className="btn btn-outline btn-sm" style={{ alignSelf: 'flex-end' }}>Запази</button>
          </form>
        </div>
      </div>
    </>
  )
}
