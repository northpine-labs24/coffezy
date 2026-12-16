import Link from 'next/link'
import ProductCard from '@/components/shop/ProductCard'
import Icon from '@/components/Icon'
import { listProducts } from '@/lib/catalog'
import { CATEGORY } from '@/lib/format'

export const metadata = { title: 'Магазин' }
export default async function Shop({ searchParams }: { searchParams: Promise<{ cat?: string; q?: string }> }) {
  const sp = await searchParams
  const cat = sp.cat && CATEGORY[sp.cat] ? sp.cat : ''
  const products = await listProducts({ cat, q: sp.q })
  return (
    <div className="wrap section">
      <h1 className="page-title">{cat ? CATEGORY[cat] : 'Всички продукти'}</h1>
      <div className="row" style={{ margin: '20px 0 28px', flexWrap: 'wrap' }}>
        <nav className="tabs">
          <Link href="/shop" className={!cat ? 'on' : ''}>Всички</Link>
          {Object.entries(CATEGORY).map(([k, l]) => <Link key={k} href={`/shop?cat=${k}`} className={cat === k ? 'on' : ''}>{l}</Link>)}
        </nav>
        <form className="search" action="/shop" role="search" style={{ marginLeft: 'auto' }}>
          <Icon name="search" size={17} color="var(--faint)" />{cat && <input type="hidden" name="cat" value={cat} />}
          <input name="q" defaultValue={sp.q} placeholder="Търсене на продукт или марка" aria-label="Търсене" />
        </form>
      </div>
      {products.length === 0 ? <p className="muted">Няма намерени продукти.</p> : <div className="grid-products">{products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>}
    </div>
  )
}
