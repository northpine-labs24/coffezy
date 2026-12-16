import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getRequest } from '@/lib/wholesale'
import { date } from '@/lib/format'
import OfferCalc from './OfferCalc'

export const metadata = { title: 'Вашата оферта', robots: { index: false } }
export default async function Offer({ params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token
  if (!/^[a-f0-9]{48}$/.test(token)) notFound()
  const d = await getRequest({ token })
  if (!d) notFound()
  const closed = d.expired || ['paid', 'rejected', 'expired'].includes(d.r.status)
  return (
    <div className="wrap section" style={{ maxWidth: 820 }}>
      <div className="between" style={{ flexWrap: 'wrap' }}>
        <span className="muted">Оферта № {d.r.number} · {d.r.company}</span>
        <span className={`badge ${closed ? 'b-grey' : 'b-green'}`}>{closed ? 'Неактивна' : `Валидна до ${date(d.r.valid_until)}`}</span>
      </div>
      <h1 className="page-title" style={{ marginTop: 6 }}>Вашата оферта</h1>
      {closed ? (
        <div className="card" style={{ marginTop: 20 }}>
          <p style={{ marginTop: 0 }}>{d.r.status === 'paid' ? 'Тази оферта е платена. Благодарим!' : 'Тази оферта вече не е активна.'}</p>
          <Link className="btn btn-green" href="/wholesale/request">Нова заявка</Link>
        </div>
      ) : d.order ? (
        <div className="card" style={{ marginTop: 20 }}><p style={{ marginTop: 0 }}>Вече потвърдихте тази оферта – поръчка № {d.order.number}.</p></div>
      ) : (
        <OfferCalc token={token} status={d.r.status} lines={d.lines.map(l => ({ product_id: l.product_id, name: l.name, brand: l.brand, bag_color: l.bag_color, top_color: l.top_color, image: l.image, qty: l.qty, tiers: l.tiers, wholesale_min: l.wholesale_min, wholesale_step: l.wholesale_step, personal_offer_over: l.personal_offer_over }))} extra={Number(d.r.extra_discount)} />
      )}
    </div>
  )
}
