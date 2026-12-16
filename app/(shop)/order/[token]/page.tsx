import { notFound } from 'next/navigation'
import Link from 'next/link'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { money, dateTime, PAY, DELIVERY } from '@/lib/format'
import Icon from '@/components/Icon'

export const metadata = { title: 'Поръчката е приета', robots: { index: false } }
export default async function OrderDone({ params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token
  if (!/^[a-f0-9]{32,64}$/.test(token)) notFound()
  const [o] = await sql`select * from orders where token = ${token}`
  if (!o) notFound()
  const items = await sql`select name, variant, qty, line_total from order_items where order_id = ${o.id} order by id`
  const s = await getSettings()
  return (
    <div className="wrap section" style={{ maxWidth: 760 }}>
      <div className="row" style={{ gap: 18, alignItems: 'center' }}>
        <span style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--pistachio)', display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name="check" size={32} width={2.4} /></span>
        <div><span className="muted">Поръчка № {o.number} · {dateTime(o.created_at)}</span><h1 className="page-title">Благодарим ви, {String(o.recipient_name).split(' ')[0]}!</h1></div>
      </div>
      <p className="muted" style={{ fontSize: 16 }}>Поръчката е приета. Ще ви се обадим, ако нещо не е ясно.</p>
      {o.payment_method === 'bank' && o.payment_status !== 'paid' && (
        <div className="card" style={{ background: 'var(--cream)', border: 'none', margin: '18px 0' }}>
          <strong style={{ fontSize: 17, color: 'var(--dark)' }}>Данни за банков превод</strong>
          <div className="kv" style={{ marginTop: 10 }}><span>Сума</span><strong>{money(o.total)}</strong></div>
          <div className="kv"><span>IBAN</span><span>{s.bank_details?.iban}</span></div>
          <div className="kv"><span>Банка</span><span>{s.bank_details?.bank}</span></div>
          <div className="kv"><span>Получател</span><span>{s.bank_details?.holder}</span></div>
          <div className="kv"><span>Основание</span><span>Поръчка № {o.number}</span></div>
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Изпращаме поръчката, щом плащането пристигне.</p>
        </div>
      )}
      <div className="card" style={{ margin: '18px 0' }}>
        {items.map((i, k) => <div key={k} className="between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 14 }}><span>{i.name}{i.variant ? ` · ${i.variant}` : ''} × {i.qty}</span><span>{money(i.line_total)}</span></div>)}
        <div className="between" style={{ paddingTop: 12, fontWeight: 600 }}><span>Общо</span><span>{money(o.total)}</span></div>
        <div style={{ marginTop: 12 }}>
          <div className="kv"><span>Доставка</span><span>{DELIVERY[o.delivery_method]} · {o.delivery_city}, {o.delivery_line}</span></div>
          <div className="kv"><span>Плащане</span><span>{PAY[o.payment_method]}</span></div>
        </div>
      </div>
      <Link href="/shop" className="btn btn-dark">Към магазина</Link>
    </div>
  )
}
