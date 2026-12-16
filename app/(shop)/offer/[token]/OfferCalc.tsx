'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'
import { eur } from '@/components/shop/Cart'
import { wholesaleTotals, type Tier } from '@/lib/pricing'
import { placeWholesaleOrder, requestPersonal, emailOffer } from '@/app/(shop)/wholesale/actions'

type L = { product_id: number; name: string; brand: string; bag_color: string; top_color: string; image: string | null; qty: number; tiers: Tier[]; wholesale_min: number; wholesale_step: number; personal_offer_over: number }
export default function OfferCalc({ token, lines, extra, status }: { token: string; lines: L[]; extra: number; status: string }) {
  const router = useRouter()
  const [qty, setQty] = useState<Record<number, number>>(Object.fromEntries(lines.map(l => [l.product_id, l.qty])))
  const [f, setF] = useState({ delivery_method: '', city: '', line: '', invoice_mol: '', invoice_address: '' })
  const [step, setStep] = useState(1)
  const [msg, setMsg] = useState(''), [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const t = wholesaleTotals(lines.map(l => ({ ...l, qty: qty[l.product_id] })), extra)
  const personal = t.lines.some(l => l.qty > l.personal_offer_over)
  const tip = t.lines.find(l => l.next && l.toNext > 0 && l.toNext <= Math.max(12, l.qty))
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const place = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!f.delivery_method) return setErr('Изберете доставка.')
    start(async () => {
      const r = await placeWholesaleOrder({ token, ...f, delivery_method: f.delivery_method as never, items: t.lines.map(l => ({ product_id: l.product_id, qty: l.qty })) })
      if (r.error) setErr(r.error); else router.push(`/order/${r.token}`)
    })
  }
  return (
    <div className="stack" style={{ gap: 16, marginTop: 20 }}>
      <div className="card" style={{ padding: 18 }}>
        {t.lines.map(l => (
          <div key={l.product_id} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
            <div className="row" style={{ gap: 12 }}>
              <span className="thumb" style={{ width: 48, height: 48 }}><Bag bag={l.bag_color} top={l.top_color} w={24} image={l.image} /></span>
              <div style={{ flex: 1 }}><strong style={{ display: 'block', fontSize: 15 }}>{l.name}</strong><span className="muted" style={{ fontSize: 13 }}>{eur(l.unit)} / оп. без ДДС · </span><span className="badge b-green" style={{ height: 22 }}>ниво {l.level}</span></div>
            </div>
            <div className="between" style={{ marginTop: 8 }}>
              <div className="stepper">
                <button type="button" disabled={step === 2 || l.qty - l.wholesale_step < l.wholesale_min} onClick={() => setQty({ ...qty, [l.product_id]: l.qty - l.wholesale_step })} aria-label="Намали">−</button>
                <span>{l.qty} оп.</span>
                <button type="button" disabled={step === 2} onClick={() => setQty({ ...qty, [l.product_id]: l.qty + l.wholesale_step })} aria-label="Увеличи">+</button>
              </div>
              <strong>{eur(l.line)}</strong>
            </div>
          </div>
        ))}
        {tip && <div className="freeship" style={{ marginTop: 12 }}><strong>Спестете още:</strong> добавете {tip.toNext} оп. „{tip.name}“ и цената пада на ниво {tip.level + 1}.</div>}
        <div className="stack" style={{ gap: 6, marginTop: 14, fontSize: 14 }}>
          <div className="between muted"><span>Сума по нива</span><span>{eur(t.subtotal)}</span></div>
          {t.tierSaving > 0 && <div className="between muted"><span>Спестявате спрямо ниво 1</span><span style={{ color: 'var(--green)', fontWeight: 600 }}>− {eur(t.tierSaving)}</span></div>}
          {t.extra > 0 && <div className="between muted"><span>Допълнителна отстъпка {extra}%</span><span style={{ color: 'var(--green)', fontWeight: 600 }}>− {eur(t.extra)}</span></div>}
          <div className="between muted"><span>ДДС 20%</span><span>{eur(t.vat)}</span></div>
          <div className="between" style={{ fontSize: 18, fontWeight: 600 }}><span>Общо с ДДС</span><span>{eur(t.total)}</span></div>
        </div>
      </div>
      {personal && (
        <div className="card" style={{ background: 'var(--cream)', border: 'none', textAlign: 'center' }}>
          <strong style={{ fontSize: 18, color: 'var(--dark)' }}>Имате право на персонална цена</strong>
          <p className="muted">При такива количества консултант ще ви предложи по-добра оферта.</p>
          {status === 'personal' || msg ? <div className="alert alert-ok">{msg || 'Ще се свържем с вас с персонална оферта.'}</div>
            : <button className="btn btn-dark" onClick={() => start(async () => { await requestPersonal(token); setMsg('Благодарим! Ще се свържем с вас с персонална оферта.') })}>Поискайте персонална оферта</button>}
        </div>
      )}
      {step === 1 ? (
        <div className="stack" style={{ gap: 10 }}>
          <button className="btn btn-green btn-block" onClick={() => setStep(2)}>{personal ? 'Или поръчайте сега с тези цени' : 'Към поръчка'} <Icon name="arrow" /></button>
          <button className="btn btn-outline btn-block" onClick={() => start(async () => { const r = await emailOffer(token); setMsg(r.ok ? 'Изпратихме офертата на имейла ви.' : 'Запазихме офертата – можете да се върнете на този адрес до края на валидността ѝ.') })}><Icon name="mail" />Изпратете ми офертата на имейл</button>
          {msg && !personal && <div className="alert alert-ok">{msg}</div>}
        </div>
      ) : (
        <form onSubmit={place} className="card stack" style={{ gap: 12 }}>
          <strong style={{ fontSize: 18, color: 'var(--dark)' }}>Доставка и фактура</strong>
          {[['econt_office', 'До офис на Еконт'], ['speedy_office', 'До офис на Спиди'], ['address', 'До адрес на обекта']].map(([k, l]) => (
            <label key={k} className="radio-card"><input type="radio" name="d" checked={f.delivery_method === k} onChange={() => setF({ ...f, delivery_method: k })} /><strong>{l}</strong></label>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <label className="label">Град<input className="input" value={f.city} onChange={set('city')} required minLength={2} /></label>
            <label className="label">{f.delivery_method === 'address' ? 'Адрес' : 'Офис'}<input className="input" value={f.line} onChange={set('line')} required minLength={3} /></label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 12 }}>
            <label className="label">МОЛ<input className="input" value={f.invoice_mol} onChange={set('invoice_mol')} required minLength={3} /></label>
            <label className="label">Адрес на фирмата (за фактурата)<input className="input" value={f.invoice_address} onChange={set('invoice_address')} required minLength={5} /></label>
          </div>
          <div className="radio-card" style={{ cursor: 'default' }}><Icon name="bank" color="var(--caramel)" /><span><strong style={{ display: 'block' }}>Плащане по банков път</strong><span className="muted" style={{ fontSize: 13 }}>Получавате данните веднага, а проформа фактура – по имейл</span></span></div>
          {err && <div className="alert alert-err" role="alert">{err}</div>}
          <button className="btn btn-green btn-block" disabled={pending}>{pending ? 'Изпращане…' : `Потвърдете поръчката · ${eur(t.total)}`}</button>
          <button type="button" onClick={() => setStep(1)} style={{ border: 'none', background: 'none', fontWeight: 600, color: 'var(--dark)' }}>← Промени количествата</button>
        </form>
      )}
    </div>
  )
}
