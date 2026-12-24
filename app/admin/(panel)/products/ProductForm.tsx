'use client'
import { startTransition, useActionState, useState } from 'react'
import { saveProduct } from './actions'

type P = Record<string, any>
export default function ProductForm({ p, tiers }: { p: P; tiers: { min_qty: number; price: number }[] }) {
  const [state, action, pending] = useActionState(saveProduct, {})
  const [ws, setWs] = useState(!!p.wholesale_enabled)
  const [price, setPrice] = useState(Number(p.retail_price) || 0)
  const rows = [...tiers, ...Array(Math.max(0, 6 - tiers.length)).fill({ min_qty: '', price: '' })].slice(0, 6)
  const F = (label: string, name: string, extra: Record<string, any> = {}) => (
    <label className="label">{label}<input className="input" name={name} defaultValue={p[name] ?? ''} {...extra} /></label>
  )
  return (
    <form onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)) }} className="stack" style={{ gap: 16 }}>
      <input type="hidden" name="id" value={p.id || ''} />
      {state?.error && <div className="alert alert-err">{state.error}</div>}
      {state?.ok && <div className="alert alert-ok">{state.ok}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Основни данни</div>
            {F('Име', 'name', { required: true, maxLength: 120 })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              {F('Марка', 'brand', { maxLength: 60 })}
              <label className="label">Категория<select className="select" name="category" defaultValue={p.category || 'beans'}><option value="beans">На зърна</option><option value="ground">Мляно</option><option value="capsules">Капсули</option><option value="tea">Чай</option><option value="machines">Кафемашини</option><option value="accessories">Аксесоари</option></select></label>
              {F('Етикет (Ново, Промо…)', 'badge', { maxLength: 30 })}
            </div>
            {F('Адрес в сайта (slug)', 'slug', { required: true, pattern: '[a-z0-9-]{2,80}', title: 'латински малки букви, цифри и тире' })}
            <label className="label">Описание<textarea className="textarea" name="description" defaultValue={p.description || ''} maxLength={5000} rows={5} /></label>
            {F('Снимка (път като /assets/… или https://…)', 'image', { maxLength: 500, placeholder: 'празно = рисувана опаковка' })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {F('Цвят на опаковката', 'bag_color', { type: 'color' })}{F('Цвят на капака', 'top_color', { type: 'color' })}
            </div>
          </div>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="between"><div><div className="card-title" style={{ margin: 0 }}>Продажба на едро</div><span className="muted" style={{ fontSize: 13 }}>Цените се виждат само от фирми с валиден ЕИК. Цени без ДДС.</span></div>
              <label className="check" style={{ alignItems: 'center' }}><input type="checkbox" name="wholesale_enabled" checked={ws} onChange={e => setWs(e.target.checked)} />Включено</label></div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, opacity: ws ? 1 : .5 }}>
              {F('Мин. количество (оп.)', 'wholesale_min', { type: 'number', min: 1, required: true })}
              {F('Стъпка (оп.)', 'wholesale_step', { type: 'number', min: 1, required: true })}
              {F('Персонална оферта над (оп.)', 'personal_offer_over', { type: 'number', min: 1, required: true })}
            </div>
            <div style={{ opacity: ws ? 1 : .5 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Цени по нива</span>
              {rows.map((t, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: 12, alignItems: 'center', marginTop: 8 }}>
                  <span className="badge b-brown">Ниво {i + 1}</span>
                  <input className="input" name={`tier_min_${i}`} type="number" min={1} placeholder="от … оп." defaultValue={t.min_qty} aria-label={`Ниво ${i + 1} от количество`} />
                  <input className="input" name={`tier_price_${i}`} type="number" min={0} step="0.01" placeholder="€ за опаковка" defaultValue={t.price} aria-label={`Ниво ${i + 1} цена`} />
                </div>
              ))}
              <p className="faint" style={{ fontSize: 12 }}>Оставете празни редовете, които не ви трябват.</p>
            </div>
          </div>
        </div>
        <div className="stack" style={{ gap: 16 }}>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Цена и пакети за дома</div>
            <label className="label">Цена на дребно (€, с ДДС)<input className="input" name="retail_price" type="number" step="0.01" min={0} required defaultValue={p.retail_price ?? ''} onChange={e => setPrice(Number(e.target.value))} /></label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {F('Отстъпка за 2 бр. (%)', 'bundle2_discount', { type: 'number', step: '0.5', min: 0, max: 90 })}
              {F('Отстъпка за 3 бр. (%)', 'bundle3_discount', { type: 'number', step: '0.5', min: 0, max: 90 })}
            </div>
            <span className="faint" style={{ fontSize: 12 }}>1 бр. = € {price.toFixed(2)}</span>
          </div>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Наличност</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {F('В склада (бр.)', 'stock', { type: 'number', min: 0, required: true })}{F('Сигнал при под', 'low_stock_at', { type: 'number', min: 0, required: true })}
            </div>
            <label className="check"><input type="checkbox" name="active" defaultChecked={p.active !== false} />Показва се в сайта</label>
          </div>
          <button className="btn btn-green" disabled={pending}>{pending ? 'Запазване…' : 'Запази продукта'}</button>
        </div>
      </div>
    </form>
  )
}
