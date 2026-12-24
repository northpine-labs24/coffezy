'use client'
import { useState } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { useCart, eur } from '@/components/shop/Cart'
import { bundlePrice, bundleDiscount } from '@/lib/pricing'

type P = { id: number; slug: string; name: string; brand: string; retail_price: number; bundle2_discount: number; bundle3_discount: number; stock: number; bag_color: string; top_color: string; image: string | null; category: string; wholesale_enabled: boolean; wholesale_min: number }
const word = (n: number, cat: string) => cat === 'capsules' || cat === 'tea' ? (n === 1 ? '1 кутия' : `${n} кутии`) : cat === 'accessories' || cat === 'machines' ? (n === 1 ? '1 бр.' : `${n} бр.`) : (n === 1 ? '1 кафе' : `${n} кафета`)

export default function ProductBuy({ p, freeOver }: { p: P; freeOver: number }) {
  const { add } = useCart()
  const [mode, setMode] = useState<'retail' | 'b2b'>('retail')
  const [size, setSize] = useState(1)
  const sizes = [1, 2, 3].filter(n => n === 1 || bundleDiscount(p, n) > 0)
  const price = bundlePrice(p.retail_price, bundleDiscount(p, size), size)
  const best = sizes[sizes.length - 1]
  return (
    <div className="stack" style={{ gap: 20 }}>
      {p.wholesale_enabled && (
        <div className="seg" role="tablist" aria-label="Купувате за">
          <button role="tab" aria-selected={mode === 'retail'} className={mode === 'retail' ? 'on' : ''} onClick={() => setMode('retail')}>За дома</button>
          <button role="tab" aria-selected={mode === 'b2b'} className={mode === 'b2b' ? 'on' : ''} onClick={() => setMode('b2b')}>За бизнеса</button>
          <span className="badge" style={{ position: 'absolute', top: -10, right: 12, transform: 'rotate(8deg)', background: 'var(--caramel)', color: '#fff', height: 22, fontSize: 10, letterSpacing: '.06em' }}>НА ЕДРО</span>
        </div>
      )}
      {mode === 'retail' && p.retail_price <= 0 ? (
        <div className="stack" style={{ gap: 10 }}><strong style={{ fontSize: 34 }}>Цена скоро</strong><span className="muted">Продуктът ще бъде наличен за поръчка скоро.</span></div>
      ) : mode === 'retail' ? (
        <>
          <div className="row" style={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 34 }}>{eur(price)}</strong>
            <span className="muted" style={{ fontSize: 14 }}>за {word(size, p.category)}</span>
            <span style={{ marginLeft: 'auto', fontSize: 14, fontWeight: 600, color: p.stock > 0 ? 'var(--green)' : '#A33A22' }}>● {p.stock > 0 ? 'В наличност' : 'Изчерпан'}</span>
          </div>
          {sizes.length > 1 && (
            <div role="radiogroup" aria-label="Пакет" style={{ display: 'grid', gridTemplateColumns: `repeat(${sizes.length}, 1fr)`, gap: 10 }}>
              {sizes.map(n => (
                <button key={n} type="button" role="radio" aria-checked={size === n} onClick={() => setSize(n)} style={{ position: 'relative', textAlign: 'left', borderRadius: 18, padding: '14px 14px', background: '#fff', border: size === n ? '2px solid var(--dark)' : '1px solid var(--line)' }}>
                  {n === best && n > 1 && <span className="badge" style={{ position: 'absolute', top: -11, right: 10, background: 'var(--caramel)', color: '#fff', height: 22, fontSize: 11 }}>Най-изгоден</span>}
                  <strong style={{ display: 'block', fontSize: 15 }}>{word(n, p.category)}</strong>
                  <span style={{ fontSize: 13, color: n > 1 ? 'var(--green)' : 'var(--muted2)', fontWeight: n > 1 ? 600 : 400 }}>{n > 1 ? `Спестявате ${bundleDiscount(p, n)}%` : 'стандартна цена'}</span>
                </button>
              ))}
            </div>
          )}
          <button className="btn btn-green btn-block" style={{ height: 58 }} disabled={p.stock <= 0}
            onClick={() => add({ product_id: p.id, slug: p.slug, name: p.name, brand: p.brand, size, unit: price, bag: p.bag_color, top: p.top_color, image: p.image })}>
            <Icon name="cart" />Добави в количката
          </button>
          <div className="stack muted" style={{ gap: 10, fontSize: 14 }}>
            <span className="row" style={{ gap: 10 }}><Icon name="truck" color="var(--caramel)" />Доставка с Еконт или Спиди · безплатна над {eur(freeOver)}</span>
            <span className="row" style={{ gap: 10 }}><Icon name="doc" color="var(--caramel)" />Връщане до 14 дни</span>
          </div>
        </>
      ) : (
        <div className="stack" style={{ gap: 16 }}>
          <div style={{ border: '1px solid var(--line)', borderRadius: 20, padding: 18 }}>
            <strong style={{ display: 'block', fontSize: 17 }}>Цена на едро – според количеството</strong>
            <p className="muted" style={{ margin: '6px 0 12px', fontSize: 14 }}>Колкото повече, толкова по-ниска цена. Цените виждате веднага след като въведете ЕИК на фирмата.</p>
            <div className="between" style={{ borderTop: '1px solid var(--line)', paddingTop: 12, fontSize: 14 }}><span className="muted">Минимално количество</span><strong>{p.wholesale_min} опаковки</strong></div>
          </div>
          {['Персонални цени по нива', 'Фактура и доставка до обекта', 'Плащане по банков път'].map(t => <span key={t} className="row" style={{ gap: 10, fontSize: 15 }}><Icon name="check" color="var(--green)" width={2.4} />{t}</span>)}
          <Link href={`/wholesale/request?p=${p.id}`} className="btn btn-dark btn-block" style={{ height: 58 }}>Заявете цена на едро <Icon name="arrow" /></Link>
        </div>
      )}
    </div>
  )
}
