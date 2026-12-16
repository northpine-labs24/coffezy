'use client'
import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'

export type CartLine = { key: string; product_id: number; slug: string; name: string; brand: string; size: number; count: number; unit: number; bag: string; top: string; image?: string | null }
type Ctx = { lines: CartLine[]; add: (l: Omit<CartLine, 'key' | 'count'>, count?: number) => void; setCount: (key: string, n: number) => void; clear: () => void; open: boolean; setOpen: (b: boolean) => void; freeOver: number; last?: CartLine }
const C = createContext<Ctx | null>(null)
export const useCart = () => useContext(C)!
const KEY = 'cz_cart_v1'

export function CartProvider({ children, freeOver }: { children: React.ReactNode; freeOver: number }) {
  const [lines, setLines] = useState<CartLine[]>([])
  const [open, setOpen] = useState(false)
  const [last, setLast] = useState<CartLine>()
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setLines(JSON.parse(s)) } catch {} }, [])
  const save = (l: CartLine[]) => { setLines(l); try { localStorage.setItem(KEY, JSON.stringify(l)) } catch {} }
  const add: Ctx['add'] = useCallback((l, count = 1) => {
    const key = `${l.product_id}:${l.size}`
    setLines(prev => {
      const ex = prev.find(x => x.key === key)
      const next = ex ? prev.map(x => x.key === key ? { ...x, count: Math.min(99, x.count + count), unit: l.unit } : x) : [...prev, { ...l, key, count }]
      try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
      setLast(next.find(x => x.key === key))
      return next
    })
    setOpen(true)
  }, [])
  const setCount = (key: string, n: number) => save(n <= 0 ? lines.filter(l => l.key !== key) : lines.map(l => l.key === key ? { ...l, count: Math.min(99, n) } : l))
  return <C.Provider value={{ lines, add, setCount, clear: () => save([]), open, setOpen, freeOver, last }}>{children}<CartDrawer /></C.Provider>
}

export const cartTotal = (lines: CartLine[]) => Math.round(lines.reduce((s, l) => s + l.unit * l.count, 0) * 100) / 100
export const eur = (n: number) => '€ ' + n.toLocaleString('bg-BG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const sizeLabel = (n: number) => n === 1 ? '1 бр.' : `пакет ${n} бр.`

export function FreeShip({ total, over }: { total: number; over: number }) {
  const left = Math.max(0, over - total)
  return (
    <div className="freeship">
      <div className="row" style={{ gap: 8 }}><Icon name="truck" size={18} color="var(--green)" />{left > 0 ? <span>Още <strong>{eur(left)}</strong> до безплатна доставка</span> : <span><strong>Безплатна доставка</strong> – поръчката ви я покрива!</span>}</div>
      <div className="track"><div style={{ width: `${Math.min(100, (total / over) * 100)}%` }} /></div>
    </div>
  )
}

export function CartLines({ compact = false }: { compact?: boolean }) {
  const { lines, setCount } = useCart()
  return (
    <div>
      {lines.map(l => (
        <div key={l.key} className="row" style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', alignItems: 'flex-start', gap: 14 }}>
          <span className="thumb" style={{ width: compact ? 64 : 84, height: compact ? 64 : 84 }}><Bag bag={l.bag} top={l.top} w={compact ? 32 : 42} image={l.image} alt={l.name} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <span className="muted" style={{ fontSize: 12 }}>{l.brand} · {sizeLabel(l.size)}</span>
            <Link href={`/product/${l.slug}`} style={{ display: 'block', fontWeight: 600, fontSize: 15 }}>{l.name}</Link>
            <div className="between" style={{ marginTop: 8 }}>
              <div className="stepper"><button type="button" aria-label="Намали" onClick={() => setCount(l.key, l.count - 1)}>−</button><span>{l.count}</span><button type="button" aria-label="Увеличи" onClick={() => setCount(l.key, l.count + 1)}>+</button></div>
              <strong>{eur(l.unit * l.count)}</strong>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function CartDrawer() {
  const { lines, open, setOpen, freeOver, last } = useCart()
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [open, setOpen])
  if (!open) return null
  const total = cartTotal(lines)
  return (
    <>
      <div className="drawer-bg" onClick={() => setOpen(false)} />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Количка">
        <div className="between" style={{ padding: '22px 24px', borderBottom: '1px solid var(--line)' }}>
          <span style={{ fontSize: 20, fontWeight: 600, color: 'var(--dark)' }}>Количка ({lines.reduce((s, l) => s + l.count, 0)})</span>
          <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Затвори"><Icon name="x" /></button>
        </div>
        <div style={{ flex: 1, overflow: 'auto', padding: '18px 24px' }} className="stack">
          {last && <div className="row" style={{ gap: 10, fontWeight: 600, color: 'var(--green)', marginBottom: 8 }}><span style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--pistachio)', display: 'grid', placeItems: 'center' }}><Icon name="check" size={15} color="var(--text)" width={2.6} /></span>Добавено в количката</div>}
          {lines.length === 0 ? <p className="muted">Количката е празна.</p> : <><FreeShip total={total} over={freeOver} /><CartLines compact /></>}
        </div>
        {lines.length > 0 && (
          <div style={{ padding: '18px 24px 24px', borderTop: '1px solid var(--line)' }} className="stack">
            <div className="between" style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}><span>Междинна сума</span><span>{eur(total)}</span></div>
            <Link href="/checkout" className="btn btn-green btn-block" onClick={() => setOpen(false)}>Към плащане <Icon name="arrow" /></Link>
            <button className="btn btn-block" style={{ background: 'none', color: 'var(--dark)' }} onClick={() => setOpen(false)}>Продължете пазаруването</button>
          </div>
        )}
      </aside>
    </>
  )
}
