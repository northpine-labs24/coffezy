import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { getRequest } from '@/lib/wholesale'
import { money, dateTime, shortWhen, REQ_STATUS } from '@/lib/format'
import { Top, ReqBadge, Badge, Avatar } from '@/components/admin/ui'
import Bag from '@/components/Bag'
import Icon from '@/components/Icon'
import { updateOffer, sendOffer, setRequestStatus, addRequestNote } from './actions'

const TABS: [string, string][] = [['', 'Всички'], ['new', 'Нови'], ['personal', 'Персонални'], ['sent', 'Чакат плащане'], ['paid', 'Платени'], ['rejected', 'Отказани']]

export default async function Wholesale({ searchParams }: { searchParams: Promise<{ status?: string; id?: string; q?: string }> }) {
  await requireUser('wholesale')
  const sp = await searchParams
  await sql`update wholesale_requests set status = 'expired' where status = 'sent' and valid_until < current_date`
  const status = TABS.some(t => t[0] === sp.status) ? sp.status || '' : ''
  const q = (sp.q || '').trim().slice(0, 80), like = `%${q}%`
  const rows = await sql`select r.id, r.number, r.company, r.status, r.created_at,
      (select count(*)::int from wholesale_items i where i.request_id = r.id) as n, (select coalesce(sum(qty),0)::int from wholesale_items i where i.request_id = r.id) as packs
    from wholesale_requests r where (${status} = '' or r.status = ${status}) and (${q} = '' or r.company ilike ${like} or r.eik ilike ${like} or r.email ilike ${like})
    order by (r.status in ('new','personal')) desc, r.created_at desc limit 200`
  const counts = Object.fromEntries((await sql`select status, count(*)::int as n from wholesale_requests group by status`).map(r => [r.status, r.n]))
  const sel = Number(sp.id) || rows[0]?.id
  const d = sel ? await getRequest({ id: sel }) : null
  const link = (extra: Record<string, string>) => '/admin/wholesale?' + new URLSearchParams(Object.entries({ status, q, ...extra }).filter(([, v]) => v) as [string, string][])
  return (
    <>
      <Top title="Заявки на едро" sub="Офертата се смята автоматично по нивата на всеки продукт" q={{ action: '/admin/wholesale', value: q }} />
      <nav className="tabs" style={{ marginBottom: 14 }}>{TABS.map(([k, l]) => <Link key={k} href={link({ status: k })} className={status === k ? 'on' : ''}>{l}{k && counts[k] ? <small>{counts[k]}</small> : null}</Link>)}</nav>
      <div style={{ display: 'grid', gridTemplateColumns: '320px minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="card" style={{ padding: 8 }}>
          {rows.length === 0 && <p className="muted" style={{ padding: 14, fontSize: 14 }}>Няма заявки.</p>}
          {rows.map(r => (
            <Link key={r.id} href={link({ id: String(r.id) })} scroll={false} style={{ display: 'block', padding: '12px 14px', borderRadius: 14, background: r.id === sel ? 'var(--cream)' : undefined }}>
              <div className="between"><strong style={{ fontSize: 14 }}>{r.company}</strong><ReqBadge s={r.status} /></div>
              <span className="muted" style={{ fontSize: 12 }}>№ {r.number} · {r.n} продукта · {r.packs} оп. · {shortWhen(r.created_at)}</span>
            </Link>
          ))}
        </div>
        {d && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="card">
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <Avatar name={d.r.company} />
                <div style={{ flex: 1 }}><span className="faint" style={{ fontSize: 13 }}>Заявка № {d.r.number} · {dateTime(d.r.created_at)}</span><h2 style={{ fontSize: 22, color: 'var(--dark)' }}>{d.r.company}</h2></div>
                <ReqBadge s={d.r.status} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 14 }}>
                {[['ЕИК', `${d.r.eik} ${d.r.eik_valid ? '✓ валиден' : '⚠ невалиден'}`], ['Контакт', d.r.contact_name], ['Телефон', d.r.phone || '—'], ['Имейл', d.r.email]].map(([a, b]) => (
                  <div key={a} style={{ background: 'var(--bg-admin)', borderRadius: 14, padding: 12, minWidth: 0 }}><span className="faint" style={{ display: 'block', fontSize: 12 }}>{a}</span><strong style={{ fontSize: 14, wordBreak: 'break-word' }}>{b}</strong></div>
                ))}
              </div>
              {d.r.note && <div className="msg" style={{ marginTop: 12 }}><div className="h"><Icon name="msg" size={15} />Бележка от клиента</div><p>{d.r.note}</p></div>}
              {d.personal && <div className="alert alert-err" style={{ marginTop: 12 }}>Голямо количество – над прага за персонална оферта. Обадете се и дайте допълнителна отстъпка.</div>}
              <div style={{ marginTop: 14 }}>
                {d.totals.lines.map(l => (
                  <div key={l.product_id} style={{ display: 'grid', gridTemplateColumns: '2.2fr .9fr 1fr 1fr 1fr', gap: 12, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--line)', fontSize: 14 }}>
                    <span className="row"><span className="thumb" style={{ width: 40, height: 40 }}><Bag bag={l.bag_color} top={l.top_color} w={20} image={l.image} /></span><strong style={{ fontSize: 13 }}>{l.name}</strong></span>
                    <span>{l.qty} оп.</span><Badge kind="green">ниво {l.level}</Badge><span>{money(l.unit)}</span><strong style={{ textAlign: 'right' }}>{money(l.line)}</strong>
                  </div>
                ))}
                <div className="stack" style={{ gap: 6, alignItems: 'flex-end', marginTop: 12, fontSize: 14 }}>
                  <span className="muted">Отстъпка по нива <strong style={{ color: 'var(--green)' }}>− {money(d.totals.tierSaving)}</strong></span>
                  {d.totals.extra > 0 && <span className="muted">Допълнителна отстъпка {Number(d.r.extra_discount)}% <strong style={{ color: 'var(--green)' }}>− {money(d.totals.extra)}</strong></span>}
                  <span className="muted">Без ДДС {money(d.totals.net)} · ДДС {money(d.totals.vat)}</span>
                  <span className="muted">Общо с ДДС <strong style={{ color: 'var(--dark)', fontSize: 20 }}>{money(d.totals.total)}</strong></span>
                </div>
              </div>
              <form action={updateOffer} className="row" style={{ marginTop: 16, padding: 14, border: '1px dashed var(--check)', borderRadius: 16, flexWrap: 'wrap' }}>
                <input type="hidden" name="id" value={d.r.id} />
                <label className="row" style={{ fontSize: 14, fontWeight: 600 }}>Допълнителна отстъпка <input className="input" name="extra_discount" type="number" min={0} max={50} step="0.5" defaultValue={Number(d.r.extra_discount)} style={{ width: 90, height: 40 }} /> %</label>
                <label className="row muted" style={{ fontSize: 13 }}>Валидна до <input className="input" type="date" name="valid_until" defaultValue={new Date(d.r.valid_until).toISOString().slice(0, 10)} style={{ width: 160, height: 40 }} /></label>
                <button className="btn btn-outline btn-sm">Преизчисли</button>
              </form>
              <div className="row" style={{ marginTop: 16, flexWrap: 'wrap' }}>
                {['new', 'personal', 'expired'].includes(d.r.status) && <form action={sendOffer}><input type="hidden" name="id" value={d.r.id} /><button className="btn btn-green btn-sm"><Icon name="mail" size={15} />Изпрати офертата</button></form>}
                {d.r.status !== 'paid' && <form action={setRequestStatus}><input type="hidden" name="id" value={d.r.id} /><input type="hidden" name="status" value="paid" /><button className="btn btn-outline btn-sm"><Icon name="check" size={15} />Плащането е получено</button></form>}
                {d.r.phone && <a className="btn btn-outline btn-sm" href={`tel:${d.r.phone}`}><Icon name="phone" size={15} />Обади се</a>}
                <a className="btn btn-outline btn-sm" href={`/offer/${d.r.token}`} target="_blank"><Icon name="ext" size={15} />Офертата както я вижда клиентът</a>
                {!['rejected', 'paid'].includes(d.r.status) && <form action={setRequestStatus}><input type="hidden" name="id" value={d.r.id} /><input type="hidden" name="status" value="rejected" /><button className="btn btn-outline btn-sm">Откажи</button></form>}
              </div>
              {d.order && <p className="muted" style={{ fontSize: 14 }}>Поръчка от тази оферта: <Link href={`/admin/orders/${d.order.id}`} style={{ fontWeight: 600, color: 'var(--dark)' }}>№ {d.order.number}</Link> · {d.order.payment_status === 'paid' ? 'платена' : 'чака плащане'}</p>}
            </div>
            <div className="card">
              <div className="card-title">История</div>
              {d.events.map(e => <div key={e.id} className="between" style={{ padding: '6px 0', fontSize: 14, borderBottom: '1px solid var(--line)' }}><span>{e.text}{e.author ? <span className="faint"> · {e.author}</span> : null}</span><span className="faint" style={{ fontSize: 12, flex: 'none' }}>{dateTime(e.created_at)}</span></div>)}
              <form action={addRequestNote} className="row" style={{ marginTop: 10 }}><input type="hidden" name="id" value={d.r.id} /><input className="input" name="text" required maxLength={2000} placeholder="Бележка (напр. говорих с клиента…)" style={{ height: 42 }} /><button className="btn btn-dark btn-sm">Добави</button></form>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
