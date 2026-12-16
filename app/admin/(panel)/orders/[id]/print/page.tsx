import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getOrder } from '@/lib/orders'
import { money, dateTime, PAY, DELIVERY } from '@/lib/format'

/** A printable packing slip for the warehouse. */
export default async function PrintOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireUser('orders')
  const d = await getOrder(Number((await params).id))
  if (!d) notFound()
  const { o, items } = d
  return (
    <div style={{ background: '#fff', padding: 32, maxWidth: 760, margin: '0 auto', fontSize: 14 }}>
      <div className="between"><img src="/assets/coffezy-logo.png" alt="Coffezy" style={{ height: 28 }} /><strong>Поръчка № {o.number} · {dateTime(o.created_at)}</strong></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, margin: '24px 0' }}>
        <div><strong>Получател</strong><br />{o.recipient_name}<br />{o.recipient_phone}<br />{o.email}</div>
        <div><strong>{DELIVERY[o.delivery_method]}</strong><br />{o.delivery_city}, {o.delivery_line}<br />Плащане: {PAY[o.payment_method]}</div>
      </div>
      {d.message && <p style={{ border: '1px solid #ccc', padding: 10, borderRadius: 8 }}><strong>Съобщение:</strong> {d.message.text}</p>}
      <table style={{ width: '100%', borderCollapse: 'collapse' }}><tbody>
        {items.map(i => <tr key={i.id} style={{ borderBottom: '1px solid #ddd' }}><td style={{ padding: 8 }}>☐</td><td>{i.name}{i.variant ? ` (${i.variant})` : ''}</td><td>{i.qty} бр.</td><td style={{ textAlign: 'right' }}>{money(i.line_total)}</td></tr>)}
      </tbody></table>
      <p style={{ textAlign: 'right', fontSize: 16 }}><strong>Общо: {money(o.total)}</strong>{o.payment_method === 'cod' ? ' – за събиране при доставка' : ''}</p>
      <script dangerouslySetInnerHTML={{ __html: 'window.onload=()=>window.print()' }} />
    </div>
  )
}
