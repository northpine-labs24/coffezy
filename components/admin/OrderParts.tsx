import Link from 'next/link'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'
import { Avatar, Badge, PayBadge, StatusBadge, PAY_ICON } from './ui'
import { money, dateTime, date, ordinal, PAY, DELIVERY, shortWhen } from '@/lib/format'
import type { FullOrder } from '@/lib/orders'
import { setTracking, setPayment, setStatus, addNote, replyToCustomer } from '@/app/admin/(panel)/orders/actions'

export function MessageBox({ text, when, title = 'Съобщение от клиента' }: { text: string; when?: string; title?: string }) {
  return <div className="msg"><div className="h"><Icon name="msg" size={15} />{title}<span className="faint" style={{ marginLeft: 'auto', fontWeight: 400 }}>{when}</span></div><p>{text}</p></div>
}

export function CustomerCard({ d, compact = false }: { d: FullOrder; compact?: boolean }) {
  const { o } = d
  const name = o.company || o.customer_name
  return (
    <div className={compact ? '' : 'card'} style={compact ? { background: 'var(--bg-admin)', borderRadius: 16, padding: 14 } : {}}>
      {!compact && <div className="card-title">Клиент<Link href={`/admin/customers/${o.customer_id}`} style={{ color: 'var(--dark)', letterSpacing: 0, textTransform: 'none', fontSize: 13 }}>Профил →</Link></div>}
      <div className="row">
        <Avatar name={name} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong style={{ display: 'block', fontSize: 16 }}>{name}</strong>
          <span className="muted" style={{ fontSize: 12 }}>
            {o.customer_type === 'business' ? `Фирма · ЕИК ${o.eik || '—'} · ${o.customer_name}` : `Дребно · ${o.has_account ? 'с профил' : 'без профил'}${o.newsletter ? ' · абонат' : ''}`}
          </span>
        </div>
        {compact && <Link href={`/admin/customers/${o.customer_id}`} style={{ fontSize: 13, fontWeight: 600, color: 'var(--dark)' }}>Профил →</Link>}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 12 }}>
        {[['Поръчки', o.customer_orders], ['Похарчено', money(o.customer_spent)], ['Клиент от', date(o.customer_since)]].map(([a, b]) => (
          <div key={String(a)} style={{ background: compact ? '#fff' : 'var(--bg-admin)', borderRadius: 12, padding: '10px 12px' }}><span className="faint" style={{ display: 'block', fontSize: 11 }}>{a}</span><strong style={{ fontSize: 15, color: 'var(--dark)' }}>{b}</strong></div>
        ))}
      </div>
      {!compact && <div style={{ marginTop: 10 }}><div className="kv"><span>Имейл</span><span>{o.email}</span></div><div className="kv"><span>Телефон</span><span>{o.recipient_phone || o.customer_phone || '—'}</span></div></div>}
      <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        {(o.recipient_phone || o.customer_phone) && <a className="chip" href={`tel:${o.recipient_phone || o.customer_phone}`}><Icon name="phone" size={15} />{compact ? o.recipient_phone || o.customer_phone : 'Обади се'}</a>}
        <a className="chip" href={`mailto:${o.email}?subject=${encodeURIComponent('Поръчка № ' + o.number)}`}><Icon name="mail" size={15} />{compact ? o.email : 'Пиши'}</a>
      </div>
    </div>
  )
}

export function DeliveryCard({ d, full = true }: { d: FullOrder; full?: boolean }) {
  const { o } = d
  return (
    <div className="card" style={full ? {} : { padding: 14, borderRadius: 16 }}>
      <div className="card-title">Доставка{full && o.tracking_number && <Badge kind="green">Изпратена</Badge>}</div>
      <strong className="row" style={{ gap: 8, fontSize: 15 }}><Icon name={o.delivery_method === 'address' ? 'pin' : 'truck'} size={17} color="var(--caramel)" />{DELIVERY[o.delivery_method]}</strong>
      <div style={{ marginTop: 8 }}>
        <div className="kv"><span>{o.delivery_method === 'address' ? 'Адрес' : 'Офис'}</span><span>{o.delivery_city}, {o.delivery_line}</span></div>
        {full && <div className="kv"><span>Получател</span><span>{o.recipient_name}{o.recipient_phone ? `, ${o.recipient_phone}` : ''}</span></div>}
        {full && <div className="kv"><span>Цена</span><span>{Number(o.delivery_fee) === 0 ? 'Безплатна' : money(o.delivery_fee)}</span></div>}
        <div className="kv"><span>Товарителница</span><span>{o.tracking_number || <span className="faint">няма още</span>}</span></div>
      </div>
      {full && (
        <form action={setTracking} className="row" style={{ gap: 8, marginTop: 12 }}>
          <input type="hidden" name="id" value={o.id} />
          <input className="input" name="tracking" placeholder="№ на товарителница" defaultValue={o.tracking_number || ''} style={{ height: 42 }} required minLength={3} />
          <button className="btn btn-green btn-sm"><Icon name="truck" size={16} />{o.tracking_number ? 'Обнови' : 'Изпрати'}</button>
        </form>
      )}
    </div>
  )
}

export function PaymentCard({ d, full = true }: { d: FullOrder; full?: boolean }) {
  const { o } = d
  return (
    <div className="card" style={full ? {} : { padding: 14, borderRadius: 16 }}>
      <div className="card-title">Плащане<PayBadge s={o.payment_status} /></div>
      <strong className="row" style={{ gap: 8, fontSize: 15 }}><Icon name={PAY_ICON[o.payment_method]} size={17} color="var(--caramel)" />{PAY[o.payment_method]}</strong>
      {full && (
        <div style={{ marginTop: 8 }}>
          <div className="kv"><span>Сума</span><span>{money(o.total)}{Number(o.cod_fee) > 0 ? ` (вкл. такса ${money(o.cod_fee)})` : ''}</span></div>
          <div className="kv"><span>Фактура</span><span>{o.invoice_requested ? <>{o.invoice_company}, ЕИК {o.invoice_eik}<br />МОЛ {o.invoice_mol}<br />{o.invoice_address}</> : <span className="faint">не е поискана</span>}</span></div>
          <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            {o.payment_status !== 'paid' && <form action={setPayment}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="payment_status" value="paid" /><button className="chip"><Icon name="check" size={15} />Отбележи като платена</button></form>}
            {o.payment_status === 'paid' && <form action={setPayment}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="payment_status" value="refunded" /><button className="chip"><Icon name="back" size={15} />Възстановена сума</button></form>}
          </div>
        </div>
      )}
    </div>
  )
}

export function Items({ d }: { d: FullOrder }) {
  const { o, items } = d
  return (
    <>
      {items.map(i => (
        <div key={i.id} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)', gap: 14 }}>
          <span className="thumb" style={{ width: 52, height: 52 }}><Bag bag={i.bag_color || '#6E3A2B'} top={i.top_color || '#3E1E16'} w={26} image={i.image} /></span>
          <div style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block', fontSize: 14 }}>{i.name}</strong><span className="faint" style={{ fontSize: 12 }}>{i.brand}{i.variant ? ` · ${i.variant}` : ''}</span></div>
          <span className="muted" style={{ fontSize: 13 }}>{i.qty} × {money(i.unit_price)}</span>
          <strong style={{ width: 90, textAlign: 'right', fontSize: 14 }}>{money(i.line_total)}</strong>
        </div>
      ))}
      <div className="stack" style={{ gap: 6, marginTop: 12, fontSize: 14 }}>
        <div className="between muted"><span>Продукти</span><span>{money(o.subtotal)}</span></div>
        {Number(o.discount) > 0 && <div className="between muted"><span>Отстъпка</span><span>− {money(o.discount)}</span></div>}
        <div className="between muted"><span>Доставка</span><span>{Number(o.delivery_fee) === 0 ? 'Безплатна' : money(o.delivery_fee)}</span></div>
        {Number(o.cod_fee) > 0 && <div className="between muted"><span>Такса наложен платеж</span><span>{money(o.cod_fee)}</span></div>}
        {Number(o.vat) > 0 && <div className="between muted"><span>ДДС 20%</span><span>{money(o.vat)}</span></div>}
        <div className="between" style={{ fontSize: 16, fontWeight: 600 }}><span>Общо {o.type === 'retail' ? '(с ДДС)' : ''}</span><span>{money(o.total)}</span></div>
      </div>
    </>
  )
}

const EV: Record<string, [string, string, string]> = {
  created: ['bag', 'var(--cream)', 'var(--caramel)'], message: ['msg', '#FBF1E3', 'var(--caramel)'], payment: ['card', '#EAF2E6', 'var(--green)'],
  email: ['mail', '#E8EEF5', '#35587A'], note: ['edit', 'var(--cream3)', 'var(--muted2)'], status: ['check', 'var(--cream3)', 'var(--muted2)'],
  shipment: ['truck', '#EAF2E6', 'var(--green)'], reply: ['mail', '#E8EEF5', '#35587A']
}
const EV_TITLE: Record<string, string> = { created: 'Поръчката е направена', message: 'Съобщение от клиента', payment: 'Плащане', email: 'Имейл', note: 'Бележка на екипа', status: 'Промяна на статуса', shipment: 'Изпращане', reply: 'Отговор до клиента' }

export function Timeline({ d }: { d: FullOrder }) {
  return (
    <div className="card">
      <div className="card-title">Съобщения и история</div>
      <div className="timeline">
        {d.events.map(e => {
          const [ic, bg, c] = EV[e.kind] || EV.note
          return (
            <div key={e.id} className="tl">
              <div className="rail"><span className="dot" style={{ background: bg }}><Icon name={ic} size={14} color={c} /></span></div>
              <div className="body">
                <div className="between"><strong style={{ fontSize: 14 }}>{EV_TITLE[e.kind]}{e.author ? ` · ${e.author}` : ''}</strong><span className="faint" style={{ fontSize: 12 }}>{dateTime(e.created_at)}</span></div>
                {e.kind !== 'created' && e.text && <p className="muted" style={{ margin: '4px 0 0', fontSize: 13, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>{e.kind === 'message' ? `„${e.text}“` : e.text}</p>}
              </div>
            </div>
          )
        })}
      </div>
      <form action={addNote} className="stack" style={{ gap: 8, marginTop: 6 }}>
        <input type="hidden" name="id" value={d.o.id} />
        <textarea className="textarea" name="text" required maxLength={2000} placeholder="Бележка за екипа или отговор до клиента…" style={{ minHeight: 70 }} />
        <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
          <button className="btn btn-outline btn-sm">Запази бележка</button>
          <button className="btn btn-dark btn-sm" formAction={replyToCustomer}><Icon name="mail" size={15} />Изпрати на клиента</button>
        </div>
      </form>
    </div>
  )
}

export function StatusSelect({ d }: { d: FullOrder }) {
  return (
    <form action={setStatus} className="row" style={{ gap: 8 }}>
      <input type="hidden" name="id" value={d.o.id} />
      <select className="select" name="status" defaultValue={d.o.status} style={{ height: 44, width: 190, borderRadius: 999 }} aria-label="Статус">
        <option value="new">Нова</option><option value="processing">Обработва се</option><option value="shipped">Изпратена</option>
        <option value="delivered">Доставена</option><option value="returned">Върната</option><option value="cancelled">Отказана</option>
      </select>
      <button className="btn btn-outline btn-sm">Смени</button>
    </form>
  )
}

export function Previous({ d }: { d: FullOrder }) {
  return (
    <div className="card">
      <div className="card-title">Предишни поръчки на клиента · {d.previous.length}</div>
      {d.previous.length === 0 && <p className="muted" style={{ fontSize: 14, margin: 0 }}>Това е първата му поръчка.</p>}
      {d.previous.map(p => (
        <Link key={p.id} href={`/admin/orders/${p.id}`} className="between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 14 }}>
          <span><strong>№ {p.number}</strong> <span className="faint">· {date(p.created_at)}</span></span><span>{money(p.total)}</span><StatusBadge s={p.status} />
        </Link>
      ))}
      {d.fav && <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Най-често купува: <strong style={{ color: 'var(--text)' }}>{d.fav.name}</strong> (×{d.fav.q})</p>}
    </div>
  )
}

export { ordinal, shortWhen }
