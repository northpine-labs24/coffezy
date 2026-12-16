import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { money, shortWhen } from '@/lib/format'
import { Top, Kpi, StatusBadge, Badge } from '@/components/admin/ui'
import Icon from '@/components/Icon'

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser('dashboard')
  const sp = await searchParams
  const [k] = await sql`select
    coalesce((select sum(total) from orders where created_at >= date_trunc('day', now() at time zone 'Europe/Sofia') at time zone 'Europe/Sofia' and status <> 'cancelled'), 0) as today_sales,
    (select count(*)::int from orders where created_at >= date_trunc('day', now() at time zone 'Europe/Sofia') at time zone 'Europe/Sofia') as today_orders,
    (select count(*)::int from orders where status = 'new') as to_ship,
    (select count(*)::int from wholesale_requests where status in ('new','personal')) as req_open,
    (select count(*)::int from wholesale_requests where status = 'personal') as req_personal,
    (select count(*)::int from wholesale_requests where status = 'sent' and valid_until >= current_date) as offers_unpaid,
    coalesce((select avg(total) from orders where created_at > now() - interval '30 days' and status <> 'cancelled'), 0) as avg_order`
  const low = await sql`select name from products where active and stock <= low_stock_at order by stock limit 5`
  const days = await sql<{ d: string; retail: number; wholesale: number }[]>`
    select to_char(g.d, 'DD.MM') as d,
      coalesce(sum(o.total) filter (where o.type = 'retail'), 0)::float as retail,
      coalesce(sum(o.total) filter (where o.type = 'wholesale'), 0)::float as wholesale
    from generate_series((now() at time zone 'Europe/Sofia')::date - 29, (now() at time zone 'Europe/Sofia')::date, interval '1 day') g(d)
    left join orders o on (o.created_at at time zone 'Europe/Sofia')::date = g.d and o.status <> 'cancelled'
    group by g.d order by g.d`
  const max = Math.max(1, ...days.map(d => d.retail + d.wholesale))
  const sumR = days.reduce((s, d) => s + d.retail, 0), sumW = days.reduce((s, d) => s + d.wholesale, 0)
  const latest = await sql`select o.id, o.number, o.type, o.total, o.status, o.created_at, o.recipient_name, c.company from orders o join customers c on c.id = o.customer_id order by o.created_at desc limit 6`
  const todo = [
    { show: k.req_open > 0, icon: 'b2b', bg: 'var(--cream)', c: 'var(--caramel)', t: k.req_open === 1 ? '1 заявка на едро чака' : `${k.req_open} заявки на едро чакат`, s: k.req_personal ? `${k.req_personal} за персонална оферта` : 'Прегледайте и изпратете оферта', href: '/admin/wholesale' },
    { show: k.to_ship > 0, icon: 'bag', bg: '#EAF2E6', c: 'var(--green)', t: k.to_ship === 1 ? '1 нова поръчка за изпращане' : `${k.to_ship} нови поръчки за изпращане`, s: 'Създайте товарителници', href: '/admin/orders?status=new' },
    { show: k.offers_unpaid > 0, icon: 'mail', bg: '#E8EEF5', c: '#35587A', t: k.offers_unpaid === 1 ? '1 неплатена оферта' : `${k.offers_unpaid} неплатени оферти`, s: 'Изпратени, още валидни', href: '/admin/wholesale?status=sent' },
    { show: low.length > 0, icon: 'alert', bg: '#F8E6E1', c: '#A33A22', t: low.length === 1 ? '1 продукт с ниска наличност' : `${low.length} продукта с ниска наличност`, s: low.map(l => l.name).join(', '), href: '/admin/products?stock=low' }
  ].filter(t => t.show)
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/Sofia', hour: '2-digit' }))
  return (
    <>
      {sp.denied && <div className="alert alert-err" style={{ marginBottom: 14 }}>Нямате достъп до този раздел.</div>}
      <Top title={`${hour < 12 ? 'Добро утро' : hour < 18 ? 'Добър ден' : 'Добър вечер'}, ${user.name.split(' ')[0]}`} sub={new Date().toLocaleDateString('bg-BG', { timeZone: 'Europe/Sofia', weekday: 'long', day: 'numeric', month: 'long' })} />
      <div className="kpis">
        <Kpi label="Продажби днес" value={money(k.today_sales)} />
        <Kpi label="Поръчки днес" value={k.today_orders} note={`${k.to_ship} чакат изпращане`} />
        <Kpi label="Заявки на едро" value={k.req_open} note="нови и за персонална оферта" />
        <Kpi label="Средна поръчка" value={money(k.avg_order)} note="последните 30 дни" />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', gap: 16, marginTop: 16 }}>
        <div className="card">
          <strong style={{ fontSize: 17, color: 'var(--dark)' }}>Продажби – последните 30 дни</strong>
          <div className="bars" style={{ marginTop: 18 }} role="img" aria-label="Продажби по дни">
            {days.map(d => <div key={d.d} data-tip={`${d.d}: ${money(d.retail + d.wholesale)}`} style={{ height: `${((d.retail + d.wholesale) / max) * 100}%` }} />)}
          </div>
          <div className="between faint" style={{ fontSize: 11, marginTop: 6 }}><span>{days[0]?.d}</span><span>днес</span></div>
          <div className="row muted" style={{ gap: 28, marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--line)', fontSize: 13 }}>
            <span>Дребно <strong style={{ color: 'var(--text)' }}>{money(sumR)}</strong></span>
            <span>Едро <strong style={{ color: 'var(--text)' }}>{money(sumW)}</strong></span>
          </div>
        </div>
        <div className="card">
          <strong style={{ fontSize: 17, color: 'var(--dark)' }}>Нужно действие</strong>
          {todo.length === 0 && <p className="muted" style={{ fontSize: 14 }}>Всичко е наред – няма чакащи задачи.</p>}
          {todo.map(t => (
            <Link key={t.t} href={t.href} className="row" style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
              <span style={{ width: 36, height: 36, borderRadius: '50%', background: t.bg, display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name={t.icon} size={17} color={t.c} /></span>
              <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block', fontSize: 14 }}>{t.t}</strong><span className="muted" style={{ fontSize: 12 }}>{t.s}</span></span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--dark)' }}>Виж →</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="between" style={{ margin: '24px 0 12px' }}>
        <strong style={{ fontSize: 17, color: 'var(--dark)' }}>Последни поръчки</strong>
        <Link href="/admin/orders" style={{ fontSize: 14, fontWeight: 600, color: 'var(--dark)' }}>Всички поръчки →</Link>
      </div>
      <div className="tbl"><table>
        <thead><tr><th>Поръчка</th><th>Клиент</th><th>Тип</th><th>Сума</th><th>Статус</th><th>Кога</th></tr></thead>
        <tbody>{latest.map(o => (
          <tr key={o.id} className="click">
            <td><Link className="rowlink" href={`/admin/orders/${o.id}`}><strong>№ {o.number}</strong></Link></td>
            <td>{o.company || o.recipient_name}</td>
            <td>{o.type === 'wholesale' ? <Badge kind="dark">Едро</Badge> : <Badge kind="grey">Дребно</Badge>}</td>
            <td>{money(o.total)}</td><td><StatusBadge s={o.status} /></td><td className="faint">{shortWhen(o.created_at)}</td>
          </tr>))}
        </tbody>
      </table></div>
    </>
  )
}
