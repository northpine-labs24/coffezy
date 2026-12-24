'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'
import { useCart, cartTotal, eur, FreeShip, CartLines } from '@/components/shop/Cart'
import { createOrder } from './actions'

type S = { free: number; office: number; address: number; cod: number; phoneReq: boolean; bank: boolean }
const DEL = [['econt_office', 'До офис на Еконт', 'Утре или вдругиден'], ['speedy_office', 'До офис на Спиди', 'Утре или вдругиден'], ['address', 'До адрес', '1–2 работни дни']] as const

export default function CheckoutForm({ s }: { s: S }) {
  const { lines, clear } = useCart()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [f, setF] = useState({ name: '', email: '', phone: '', delivery_method: '', city: '', line: '', payment_method: '', note: '', invoice: false, invoice_company: '', invoice_eik: '', invoice_mol: '', invoice_address: '', terms: false, website: '' })
  const [err, setErr] = useState('')
  const [pending, start] = useTransition()
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value })
  const sub = cartTotal(lines)
  const fee = !f.delivery_method ? null : sub >= s.free ? 0 : f.delivery_method === 'address' ? s.address : s.office
  const cod = f.payment_method === 'cod' ? s.cod : 0
  const total = sub + (fee || 0) + cod
  if (lines.length === 0) return <div className="stack" style={{ gap: 16, alignItems: 'flex-start' }}><h1 className="page-title">Количката е празна</h1><Link href="/shop" className="btn btn-green">Към магазина</Link></div>

  const next = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!f.delivery_method) return setErr('Изберете начин на доставка.')
    setStep(2); window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!f.payment_method) return setErr('Изберете начин на плащане.')
    if (!f.terms) return setErr('Трябва да приемете общите условия.')
    start(async () => {
      const r = await createOrder({ ...f, delivery_method: f.delivery_method as never, payment_method: f.payment_method as never, terms: true as const, lines: lines.map(l => ({ product_id: l.product_id, size: l.size, count: l.count })) })
      if (r.error) { setErr(r.error); return }
      clear(); router.push(`/order/${r.token}`)
    })
  }
  const officeLabel = f.delivery_method === 'address' ? 'Улица, номер, вход, етаж' : 'Офис (име или адрес на офиса)'
  return (
    <div className="checkout">
      <div className="stack" style={{ gap: 22 }}>
        <h1 className="page-title">Поръчка</h1>
        <div className="steps">
          <div className={'on' + (step === 1 ? ' cur' : '')}><div className="bar" /><span>1. Данни и доставка</span></div>
          <div className={(step === 2 ? 'on cur' : '')}><div className="bar" /><span>2. Плащане</span></div>
        </div>
        {step === 1 ? (
          <form onSubmit={next} className="stack" style={{ gap: 14 }}>
            <h2 style={{ fontSize: 20, color: 'var(--dark)' }}>Вашите данни</h2>
            <label className="label">Име и фамилия<input className="input" value={f.name} onChange={set('name')} required minLength={3} autoComplete="name" /></label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <label className="label"><span>Имейл <span className="req">*</span></span><input className="input" type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
              <label className="label"><span>Телефон {s.phoneReq ? <span className="req">* за куриера</span> : <span className="opt">по желание</span>}</span><input className="input" type="tel" value={f.phone} onChange={set('phone')} required={s.phoneReq} autoComplete="tel" placeholder="+359…" /></label>
            </div>
            <h2 style={{ fontSize: 20, color: 'var(--dark)', marginTop: 10 }}>Начин на доставка</h2>
            <div className="stack" style={{ gap: 10 }} role="radiogroup">
              {DEL.map(([k, t, d]) => (
                <label key={k} className="radio-card">
                  <input type="radio" name="delivery" value={k} checked={f.delivery_method === k} onChange={() => setF({ ...f, delivery_method: k })} />
                  <span style={{ flex: 1 }}><strong style={{ display: 'block', fontSize: 15 }}>{t}</strong><span className="muted" style={{ fontSize: 13 }}>{d}</span></span>
                  <strong>{sub >= s.free ? 'Безплатно' : eur(k === 'address' ? s.address : s.office)}</strong>
                </label>
              ))}
            </div>
            {f.delivery_method && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 14 }}>
                <label className="label">Град<input className="input" value={f.city} onChange={set('city')} required minLength={2} autoComplete="address-level2" /></label>
                <label className="label">{officeLabel}<input className="input" value={f.line} onChange={set('line')} required minLength={3} autoComplete={f.delivery_method === 'address' ? 'street-address' : 'off'} /></label>
              </div>
            )}
            <label className="label">Бележка към поръчката <span className="opt">по желание</span><textarea className="textarea" value={f.note} onChange={set('note')} maxLength={1000} placeholder="Напр. звъннете преди доставка" /></label>
            <input className="visually-hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} aria-hidden="true" />
            {err && <div className="alert alert-err" role="alert">{err}</div>}
            <div className="between" style={{ marginTop: 6 }}><Link href="/shop" style={{ fontWeight: 600, color: 'var(--dark)' }}>← Към магазина</Link><button className="btn btn-green" style={{ minWidth: 240 }}>Към плащане <Icon name="arrow" /></button></div>
          </form>
        ) : (
          <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
            <div style={{ border: '1px solid var(--line)', borderRadius: 18, padding: '4px 18px' }}>
              {[['Контакт', `${f.name} · ${f.email}${f.phone ? ' · ' + f.phone : ''}`], ['Доставка', `${DEL.find(x => x[0] === f.delivery_method)?.[1]} · ${f.city}, ${f.line}`]].map(([a, b], i) => (
                <div key={a} className="row" style={{ padding: '12px 0', borderBottom: i === 0 ? '1px solid var(--line)' : 'none', fontSize: 14 }}><span className="faint" style={{ width: 80 }}>{a}</span><span style={{ flex: 1 }}>{b}</span><button type="button" onClick={() => setStep(1)} style={{ border: 'none', background: 'none', fontWeight: 600, color: 'var(--dark)' }}>Промени</button></div>
              ))}
            </div>
            <h2 style={{ fontSize: 20, color: 'var(--dark)', marginTop: 6 }}>Начин на плащане</h2>
            <div className="stack" style={{ gap: 10 }} role="radiogroup">
              <label className="radio-card"><input type="radio" name="pay" checked={f.payment_method === 'cod'} onChange={() => setF({ ...f, payment_method: 'cod' })} /><Icon name="cash" color="var(--caramel)" /><span style={{ flex: 1 }}><strong style={{ display: 'block' }}>Наложен платеж</strong><span className="muted" style={{ fontSize: 13 }}>Плащате при получаване</span></span><strong>+ {eur(s.cod)}</strong></label>
              {s.bank && <label className="radio-card"><input type="radio" name="pay" checked={f.payment_method === 'bank'} onChange={() => setF({ ...f, payment_method: 'bank' })} /><Icon name="bank" color="var(--caramel)" /><span style={{ flex: 1 }}><strong style={{ display: 'block' }}>Банков превод</strong><span className="muted" style={{ fontSize: 13 }}>Изпращаме след получаване на плащането</span></span></label>}
            </div>
            <label className="check"><input type="checkbox" checked={f.invoice} onChange={set('invoice')} />Искам фактура</label>
            {f.invoice && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <label className="label">Фирма<input className="input" value={f.invoice_company} onChange={set('invoice_company')} required /></label>
                <label className="label">ЕИК<input className="input" value={f.invoice_eik} onChange={set('invoice_eik')} required inputMode="numeric" pattern="\d{9}(\d{4})?" /></label>
                <label className="label">МОЛ<input className="input" value={f.invoice_mol} onChange={set('invoice_mol')} required /></label>
                <label className="label">Адрес на фирмата<input className="input" value={f.invoice_address} onChange={set('invoice_address')} required /></label>
              </div>
            )}
            <label className="check"><input type="checkbox" checked={f.terms} onChange={set('terms')} /><span>Приемам <a href="/obshti-usloviya" target="_blank" style={{ textDecoration: 'underline' }}>общите условия</a> и <a href="/poveritelnost" target="_blank" style={{ textDecoration: 'underline' }}>политиката за поверителност</a></span></label>
            {err && <div className="alert alert-err" role="alert">{err}</div>}
            <div className="between" style={{ marginTop: 6, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => setStep(1)} style={{ border: 'none', background: 'none', fontWeight: 600, color: 'var(--dark)' }}>← Обратно</button>
              <button className="btn btn-green" style={{ minWidth: 260 }} disabled={pending}>{pending ? 'Изпращане…' : `Поръчай · ${eur(total)}`}</button>
            </div>
            <span className="row faint" style={{ gap: 6, fontSize: 12, justifyContent: 'center' }}><Icon name="lock" size={14} />Данните ви са защитени · връщане до 14 дни</span>
          </form>
        )}
      </div>
      <aside className="summary">
        <span style={{ fontSize: 18, fontWeight: 600, color: 'var(--dark)' }}>Вашата поръчка</span>
        <FreeShip total={sub} over={s.free} />
        <CartLines compact />
        <div className="stack" style={{ gap: 8, fontSize: 14 }}>
          <div className="between muted"><span>Продукти</span><span>{eur(sub)}</span></div>
          <div className="between muted"><span>Доставка</span><span>{fee === null ? 'избира се' : fee === 0 ? 'Безплатна' : eur(fee)}</span></div>
          {cod > 0 && <div className="between muted"><span>Такса наложен платеж</span><span>{eur(cod)}</span></div>}
        </div>
        <div className="between" style={{ borderTop: '1px solid var(--line2)', paddingTop: 14 }}><span style={{ fontWeight: 600 }}>Общо <span className="faint" style={{ fontSize: 13, fontWeight: 400 }}>с ДДС</span></span><strong style={{ fontSize: 24, color: 'var(--dark)' }}>{eur(total)}</strong></div>
      </aside>
    </div>
  )
}
