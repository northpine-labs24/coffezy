import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { getOrder } from '@/lib/orders'
import { money, shortWhen, ordinal, PAY } from '@/lib/format'
import { Top, Badge, StatusBadge, PAY_ICON } from '@/components/admin/ui'
import { CustomerCard, DeliveryCard, PaymentCard, MessageBox, Items } from '@/components/admin/OrderParts'
import Icon from '@/components/Icon'

const TABS: [string, string][] = [['', 'Всички'], ['new', 'Нови'], ['processing', 'Обработват се'], ['shipped', 'Изпратени'], ['delivered', 'Доставени'], ['returned', 'Върнати']]

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser('orders')
  const sp = await searchParams
  const status = TABS.some(t => t[0] === sp.status) ? sp.status || '' : ''
  const q = (sp.q || '').trim().slice(0, 80)
  const msg = sp.msg === '1'
  const type = sp.type === 'wholesale' || sp.type === 'retail' ? sp.type : ''
  const like = `%${q}%`
  const rows = await sql`
    select o.id, o.number, o.type, o.total, o.status, o.payment_method, o.payment_status, o.created_at, o.recipient_name, c.company,
      (select count(*)::int from orders x where x.customer_id = o.customer_id and x.created_at <= o.created_at) as nth,
      exists(select 1 from order_events e where e.order_id = o.id and e.kind = 'message') as has_msg
    from orders o join customers c on c.id = o.customer_id
    where (${status} = '' or o.status = ${status})
      and (${type} = '' or o.type = ${type})
      and (${!msg} or exists(select 1 from order_events e where e.order_id = o.id and e.kind = 'message'))
      and (${q} = '' or o.number::text = ${q} or o.recipient_name ilike ${like} or o.email ilike ${like} or coalesce(o.recipient_phone,'') ilike ${like} or coalesce(c.company,'') ilike ${like})
    order by o.created_at desc limit 200`
  const counts = Object.fromEntries((await sql`select status, count(*)::int as n from orders group by status`).map(r => [r.status, r.n]))
  const selId = Number(sp.id) || rows[0]?.id
  const d = selId ? await getOrder(selId) : null
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ status, q, msg: msg ? '1' : '', type, ...extra }).filter(([, v]) => v) as [string, string][])
    return '/admin/orders' + (p.toString() ? `?${p}` : '')
  }
  return (
    <>
      <Top title="Поръчки" q={{ action: '/admin/orders', value: q, hidden: status ? { status } : {} }} />
      <div className="row" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <nav className="tabs">{TABS.map(([k, l]) => <Link key={k} href={qs({ status: k, id: '' })} className={status === k ? 'on' : ''}>{l}{k && counts[k] ? <small>{counts[k]}</small> : null}</Link>)}</nav>
        <span style={{ marginLeft: 'auto' }} />
        <Link href={qs({ msg: msg ? '' : '1', id: '' })} className="chip" style={msg ? { background: 'var(--dark)', color: '#fff' } : {}}><Icon name="msg" size={15} />Със съобщение</Link>
        <Link href={qs({ type: type === 'wholesale' ? '' : 'wholesale', id: '' })} className="chip" style={type === 'wholesale' ? { background: 'var(--dark)', color: '#fff' } : {}}>Само едро</Link>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(360px, 460px)', gap: 16, alignItems: 'start' }}>
        <div className="tbl"><table>
          <thead><tr><th>Поръчка</th><th>Клиент</th><th></th><th>Сума</th><th>Статус</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 30, textAlign: 'center' }}>Няма поръчки по този филтър.</td></tr>}
            {rows.map(o => (
              <tr key={o.id} className={'click' + (o.id === selId ? ' sel' : '')}>
                <td><Link className="rowlink" href={qs({ id: String(o.id) })} scroll={false}><strong>№ {o.number}</strong><span className="faint" style={{ display: 'block', fontSize: 12 }}>{shortWhen(o.created_at)}</span></Link></td>
                <td><Link className="rowlink" href={qs({ id: String(o.id) })} scroll={false}>
                  <strong className="row" style={{ gap: 6, fontSize: 14 }}>{o.company || o.recipient_name}{o.type === 'wholesale' && <Badge kind="dark">Едро</Badge>}</strong>
                  {o.nth === 1 ? <Badge kind="green">Нов клиент</Badge> : <span className="muted" style={{ fontSize: 12 }}>{ordinal(o.nth)}</span>}
                </Link></td>
                <td>{o.has_msg && <span title="Има съобщение от клиента"><Icon name="msg" size={17} color="var(--caramel)" /></span>}</td>
                <td><strong>{money(o.total)}</strong><span className="row muted" style={{ gap: 5, fontSize: 12 }}><Icon name={PAY_ICON[o.payment_method]} size={13} />{PAY[o.payment_method]}{o.payment_status === 'paid' ? ' ✓' : ''}</span></td>
                <td><StatusBadge s={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        {d && (
          <aside className="card stack" style={{ gap: 14, position: 'sticky', top: 20 }}>
            <div className="row">
              <div style={{ flex: 1 }}><span className="faint" style={{ fontSize: 12 }}>{shortWhen(d.o.created_at)} · {d.o.type === 'wholesale' ? 'Едро' : 'Дребно'}</span><h2 style={{ fontSize: 22, color: 'var(--dark)' }}>Поръчка № {d.o.number}</h2></div>
              <StatusBadge s={d.o.status} />
              <Link href={`/admin/orders/${d.o.id}`} className="chip" title="Отвори поръчката"><Icon name="ext" size={15} /></Link>
            </div>
            <CustomerCard d={d} compact />
            {d.message && <MessageBox text={d.message.text} when="при поръчката" />}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}><DeliveryCard d={d} full={false} /><PaymentCard d={d} full={false} /></div>
            <div><div className="card-title">Продукти · {d.items.reduce((s, i) => s + i.qty, 0)} бр.</div><Items d={d} /></div>
            <Link href={`/admin/orders/${d.o.id}`} className="btn btn-green">Отвори поръчката</Link>
          </aside>
        )}
      </div>
    </>
  )
}
