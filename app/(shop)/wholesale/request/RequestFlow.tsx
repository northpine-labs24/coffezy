'use client'
import { useState, useTransition } from 'react'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'
import { createRequest } from '../actions'
import { KIND } from '@/lib/format'

type P = { id: number; name: string; brand: string; category: string; bag_color: string; top_color: string; image: string | null; wholesale_min: number; wholesale_step: number; levels: number[] }

export default function RequestFlow({ products, start, minOrder }: { products: P[]; start: number | null; minOrder: number }) {
  const byId = Object.fromEntries(products.map(p => [p.id, p]))
  const [items, setItems] = useState<Record<number, number>>(() => start && byId[start] ? { [start]: byId[start].wholesale_min } : {})
  const [step, setStep] = useState(1)
  const [sheet, setSheet] = useState(false)
  const [q, setQ] = useState('')
  const [f, setF] = useState({ company: '', eik: '', name: '', phone: '', email: '', note: '', consent: false, website: '' })
  const [err, setErr] = useState('')
  const [pending, startT] = useTransition()
  const ids = Object.keys(items).map(Number)
  const total = ids.reduce((s, id) => s + items[id], 0)
  const setQty = (id: number, v: number) => setItems(x => ({ ...x, [id]: Math.max(byId[id].wholesale_min, v) }))
  const remove = (id: number) => setItems(x => { const n = { ...x }; delete n[id]; return n })
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value })
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    startT(async () => {
      const r = await createRequest({ ...f, consent: f.consent as true, items: ids.map(id => ({ product_id: id, qty: items[id] })) })
      if (r?.error) setErr(r.error)
    })
  }
  const levels = (p: P, qty: number) => {
    const cur = p.levels.filter(l => qty >= l).length
    const next = p.levels.find(l => l > qty)
    return (
      <div style={{ marginTop: 10 }}>
        <div className="tiers">{p.levels.map((l, i) => <div key={l} className={i < cur ? 'on' : ''}><div className="b" /><span>{l}+ оп.</span></div>)}</div>
        <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: 'var(--caramel)', fontWeight: 500 }}>{next ? `Още ${next - qty} оп. до по-ниска цена (ниво ${cur + 1})` : 'Най-ниската цена ✓'}</span>
      </div>
    )
  }
  const filtered = products.filter(p => !q || (p.name + ' ' + p.brand).toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div>
        <span className="eyebrow" style={{ color: 'var(--caramel)' }}>ЗАЯВКА ЗА ОФЕРТА НА ЕДРО</span>
        <h1 className="page-title" style={{ marginTop: 6 }}>{step === 1 ? 'Вашата заявка' : 'Как да се свържем с вас?'}</h1>
      </div>
      <div className="steps"><div className={'on' + (step === 1 ? ' cur' : '')}><div className="bar" /><span>1. Продукти</span></div><div className={step === 2 ? 'on cur' : ''}><div className="bar" /><span>2. Фирма и контакти</span></div></div>
      {step === 1 ? (
        <>
          {ids.length === 0 && <p className="muted">Добавете продуктите, които ви интересуват.</p>}
          {ids.map(id => { const p = byId[id]; return (
            <div key={id} style={{ border: '1px solid var(--line)', borderRadius: 20, padding: 14 }}>
              <div className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
                <span className="thumb" style={{ width: 64, height: 64 }}><Bag bag={p.bag_color} top={p.top_color} w={32} image={p.image} /></span>
                <div style={{ flex: 1 }}>
                  <span className="muted" style={{ fontSize: 12 }}>{p.brand} · {KIND[p.category]}</span>
                  <strong style={{ display: 'block' }}>{p.name}</strong>
                  <div className="between" style={{ marginTop: 8 }}>
                    <div className="stepper">
                      <button type="button" aria-label="Намали" disabled={items[id] - p.wholesale_step < p.wholesale_min} onClick={() => setQty(id, items[id] - p.wholesale_step)}>−</button>
                      <input aria-label="Количество" type="number" min={p.wholesale_min} value={items[id]} onChange={e => setQty(id, Number(e.target.value) || p.wholesale_min)} />
                      <button type="button" aria-label="Увеличи" onClick={() => setQty(id, items[id] + p.wholesale_step)}>+</button>
                    </div>
                    <button type="button" onClick={() => remove(id)} aria-label="Премахни" style={{ border: 'none', background: 'none' }}><Icon name="trash" color="var(--faint)" /></button>
                  </div>
                </div>
              </div>
              {levels(p, items[id])}
              <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: 'var(--muted2)' }}>Минимум {p.wholesale_min} оп. за този продукт</span>
            </div>
          )})}
          <button type="button" onClick={() => setSheet(true)} style={{ height: 54, border: '1.5px dashed var(--check)', borderRadius: 18, background: '#fff', fontWeight: 600, color: 'var(--dark)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icon name="plus" />Добавете {ids.length ? 'още ' : ''}продукти</button>
          <div>
            <div className="between" style={{ fontSize: 13 }}><span className="muted">Минимална поръчка: {minOrder} оп.</span><span style={{ fontWeight: 600, color: total >= minOrder ? 'var(--green)' : 'var(--caramel)' }}>{total} оп.</span></div>
            <div className="freeship" style={{ padding: 0, background: 'none' }}><div className="track"><div style={{ width: `${Math.min(100, total / minOrder * 100)}%` }} /></div></div>
          </div>
          <button className="btn btn-green btn-block" disabled={!ids.length || total < minOrder} onClick={() => { setStep(2); window.scrollTo({ top: 0 }) }}>Напред <Icon name="arrow" /></button>
        </>
      ) : (
        <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
            <label className="label">Фирма<input className="input" value={f.company} onChange={set('company')} required autoComplete="organization" /></label>
            <label className="label">ЕИК<input className="input" value={f.eik} onChange={set('eik')} required inputMode="numeric" pattern="\d{9}(\d{4})?" title="9 или 13 цифри" /></label>
          </div>
          <label className="label">Вашето име<input className="input" value={f.name} onChange={set('name')} required autoComplete="name" /></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="label">Телефон<input className="input" type="tel" value={f.phone} onChange={set('phone')} required autoComplete="tel" /></label>
            <label className="label">Имейл<input className="input" type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
          </div>
          <label className="label">Бележка <span className="opt">по желание</span><textarea className="textarea" value={f.note} onChange={set('note')} maxLength={1000} placeholder="Напр. нужна ни е и машина под наем…" /></label>
          <input className="visually-hidden" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} aria-hidden="true" />
          <label className="check"><input type="checkbox" checked={f.consent} onChange={set('consent')} required />Съгласен/на съм данните ми да бъдат използвани за изготвяне на оферта.</label>
          {err && <div className="alert alert-err" role="alert">{err}</div>}
          <button className="btn btn-green btn-block" disabled={pending}>{pending ? 'Проверка…' : 'Вижте цените'} <Icon name="arrow" /></button>
          <button type="button" onClick={() => setStep(1)} style={{ border: 'none', background: 'none', fontWeight: 600, color: 'var(--dark)' }}>← Обратно към продуктите</button>
          <p className="faint" style={{ fontSize: 12, textAlign: 'center', margin: 0 }}>Цените на едро се показват веднага след проверка на ЕИК.</p>
        </form>
      )}
      {sheet && (
        <>
          <div className="drawer-bg" onClick={() => setSheet(false)} />
          <aside className="drawer" role="dialog" aria-modal="true" aria-label="Добавете продукти">
            <div className="between" style={{ padding: '20px 22px 10px' }}><span style={{ fontSize: 18, fontWeight: 600, color: 'var(--dark)' }}>Добавете продукти</span><button className="icon-btn" onClick={() => setSheet(false)} aria-label="Затвори"><Icon name="x" /></button></div>
            <div style={{ padding: '0 22px' }}><div className="search" style={{ width: '100%' }}><Icon name="search" size={17} color="var(--faint)" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Търсете продукт или марка" aria-label="Търсене" /></div></div>
            <div style={{ flex: 1, overflow: 'auto', padding: '8px 22px' }}>
              {filtered.map(p => (
                <div key={p.id} className="row" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
                  <span className="thumb" style={{ width: 52, height: 52 }}><Bag bag={p.bag_color} top={p.top_color} w={26} image={p.image} /></span>
                  <span style={{ flex: 1 }}><span className="muted" style={{ fontSize: 12 }}>{KIND[p.category]} · мин. {p.wholesale_min} оп.</span><strong style={{ display: 'block', fontSize: 14 }}>{p.name}</strong></span>
                  {items[p.id] ? <span className="badge b-green"><Icon name="check" size={13} />Добавен</span>
                    : <button className="chip" onClick={() => setItems(x => ({ ...x, [p.id]: p.wholesale_min }))}><Icon name="plus" size={14} />Добави</button>}
                </div>
              ))}
            </div>
            <div style={{ padding: '14px 22px 22px' }}><button className="btn btn-green btn-block" onClick={() => setSheet(false)}>Готово · {ids.length} {ids.length === 1 ? 'продукт' : 'продукта'}</button></div>
          </aside>
        </>
      )}
    </div>
  )
}
