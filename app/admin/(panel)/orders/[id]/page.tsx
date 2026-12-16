import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getOrder } from '@/lib/orders'
import { dateTime } from '@/lib/format'
import { Badge } from '@/components/admin/ui'
import { CustomerCard, DeliveryCard, PaymentCard, MessageBox, Items, Timeline, StatusSelect, Previous } from '@/components/admin/OrderParts'
import Icon from '@/components/Icon'

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser('orders')
  const id = Number((await params).id)
  const d = Number.isInteger(id) ? await getOrder(id) : null
  if (!d) notFound()
  const { o } = d
  return (
    <>
      <div className="faint" style={{ fontSize: 13, marginBottom: 6 }}><Link href="/admin/orders">Поръчки</Link> / № {o.number}</div>
      <div className="row" style={{ marginBottom: 18, flexWrap: 'wrap' }}>
        <h1 style={{ fontSize: 30, color: 'var(--dark)', letterSpacing: '-.02em' }}>Поръчка № {o.number}</h1>
        <Badge kind={o.type === 'wholesale' ? 'dark' : 'grey'}>{o.type === 'wholesale' ? 'Едро' : 'Дребно'}</Badge>
        {d.message && <Badge kind="brown">Има съобщение</Badge>}
        <span className="faint" style={{ fontSize: 13 }}>{dateTime(o.created_at)}</span>
        <span style={{ marginLeft: 'auto' }} />
        <StatusSelect d={d} />
        <a className="btn btn-outline btn-sm" href={`/admin/orders/${o.id}/print`} target="_blank"><Icon name="print" size={16} />Печат</a>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card"><div className="card-title">Продукти · {d.items.reduce((s, i) => s + i.qty, 0)} бр.</div><Items d={d} /></div>
          <Timeline d={d} />
        </div>
        <div className="stack" style={{ gap: 16 }}>
          {d.message && <MessageBox text={d.message.text} when={dateTime(d.message.created_at)} />}
          <CustomerCard d={d} />
          <DeliveryCard d={d} />
          <PaymentCard d={d} />
          <Previous d={d} />
        </div>
      </div>
    </>
  )
}
