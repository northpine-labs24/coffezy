import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { money, date } from '@/lib/format'
import { Top, Badge, Avatar, Kpi } from '@/components/admin/ui'

export default async function Customers({ searchParams }: { searchParams: Promise<{ type?: string; q?: string }> }) {
  await requireUser('customers')
  const sp = await searchParams
  const type = sp.type === 'business' ? 'business' : 'retail'
  const q = (sp.q || '').trim().slice(0, 80), like = `%${q}%`
  const rows = await sql`
    select c.*, count(o.id)::int as orders, coalesce(sum(o.total) filter (where o.status not in ('cancelled','returned')), 0) as spent, max(o.created_at) as last
    from customers c left join orders o on o.customer_id = c.id
    where c.type = ${type} and (${q} = '' or c.name ilike ${like} or c.email ilike ${like} or coalesce(c.phone,'') ilike ${like} or coalesce(c.company,'') ilike ${like} or coalesce(c.eik,'') ilike ${like})
    group by c.id order by max(o.created_at) desc nulls last, c.created_at desc limit 300`
  const [k] = await sql`select (select count(*)::int from customers where type = 'retail') as retail, (select count(*)::int from customers where type = 'business') as business,
    (select count(*)::int from (select customer_id from orders group by customer_id having count(*) > 1) x) as repeat,
    (select count(*)::int from newsletter) as subs`
  return (
    <>
      <Top title="Клиенти" q={{ action: '/admin/customers', value: q, hidden: { type } }} />
      <div className="kpis" style={{ marginBottom: 16 }}>
        <Kpi label="Клиенти на дребно" value={k.retail} />
        <Kpi label="Бизнес клиенти" value={k.business} />
        <Kpi label="Поръчали повече от веднъж" value={k.repeat} />
        <Kpi label="Абонати на бюлетина" value={k.subs} />
      </div>
      <nav className="tabs" style={{ marginBottom: 14 }}>
        <Link href="/admin/customers?type=retail" className={type === 'retail' ? 'on' : ''}>Дребно<small>{k.retail}</small></Link>
        <Link href="/admin/customers?type=business" className={type === 'business' ? 'on' : ''}>Бизнес<small>{k.business}</small></Link>
      </nav>
      <div className="tbl"><table>
        <thead><tr><th>{type === 'business' ? 'Фирма' : 'Клиент'}</th>{type === 'business' && <th>ЕИК</th>}<th>Контакт</th><th>Поръчки</th><th>Похарчено</th><th>Последна</th>{type === 'business' && <th>Ценова група</th>}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={7} className="muted" style={{ padding: 30, textAlign: 'center' }}>Няма клиенти.</td></tr>}
          {rows.map(c => (
            <tr key={c.id} className="click">
              <td><Link className="row rowlink" href={`/admin/customers/${c.id}`} style={{ display: 'flex' }}><Avatar name={c.company || c.name} size={36} /><span><strong>{c.company || c.name}</strong>{c.orders > 1 && <span className="muted" style={{ display: 'block', fontSize: 12 }}>Редовен клиент</span>}</span></Link></td>
              {type === 'business' && <td>{c.eik}{c.eik_verified ? ' ✓' : ''}</td>}
              <td className="muted" style={{ fontSize: 13 }}>{c.email}<br />{c.phone}</td>
              <td><strong>{c.orders}</strong></td><td>{money(c.spent)}</td><td className="faint">{c.last ? date(c.last) : '—'}</td>
              {type === 'business' && <td><Badge kind="brown">{c.price_group}</Badge></td>}
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  )
}
