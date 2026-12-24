import { notFound } from 'next/navigation'
import Link from 'next/link'
import Bag from '@/components/Bag'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { KIND, CATEGORY } from '@/lib/format'
import ProductBuy from './ProductBuy'
import ProductCard from '@/components/shop/ProductCard'
import { listProducts } from '@/lib/catalog'

async function load(slug: string) {
  const [p] = await sql`select * from products where slug = ${slug} and active`
  return p
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug)
  return p ? { title: p.name, description: `${p.name} – ${p.brand}. ${String(p.description).slice(0, 140)}` } : {}
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug)
  if (!p) notFound()
  const s = await getSettings()
  const related = (await listProducts({ cat: p.category, limit: 5 })).filter(r => r.id !== p.id).slice(0, 4)
  const jsonLd = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, brand: { '@type': 'Brand', name: p.brand }, description: p.description, ...(Number(p.retail_price) > 0 && { offers: { '@type': 'Offer', priceCurrency: 'EUR', price: Number(p.retail_price).toFixed(2), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } }) }
  return (
    <div className="wrap section">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <div className="faint" style={{ fontSize: 13, marginBottom: 20 }}><Link href="/">Начало</Link> / <Link href={`/shop?cat=${p.category}`}>{CATEGORY[p.category]}</Link> / <span style={{ color: 'var(--text)' }}>{p.name}</span></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', gap: 56 }}>
        <div style={{ background: 'var(--cream)', borderRadius: 28, minHeight: 460, display: 'grid', placeItems: 'center' }}><Bag bag={p.bag_color} top={p.top_color} w={240} image={p.image} alt={p.name} /></div>
        <div className="stack" style={{ gap: 22 }}>
          <div>
            <span className="muted" style={{ fontSize: 14 }}>{p.brand} · {KIND[p.category]}</span>
            <h1 style={{ fontSize: 'clamp(30px, 3.4vw, 42px)', letterSpacing: '-.02em', color: 'var(--dark)', marginTop: 6 }}>{p.name}</h1>
          </div>
          <ProductBuy p={{ id: p.id, slug: p.slug, name: p.name, brand: p.brand, retail_price: Number(p.retail_price), bundle2_discount: Number(p.bundle2_discount), bundle3_discount: Number(p.bundle3_discount), stock: p.stock, bag_color: p.bag_color, top_color: p.top_color, image: p.image, category: p.category, wholesale_enabled: p.wholesale_enabled, wholesale_min: p.wholesale_min }} freeOver={Number(s.free_delivery_over)} />
          {p.description && <div><h2 style={{ fontSize: 18, marginBottom: 8 }}>Описание</h2><p className="muted" style={{ lineHeight: 1.65, margin: 0, whiteSpace: 'pre-wrap' }}>{p.description}</p></div>}
        </div>
      </div>
      {related.length > 0 && (<><h2 style={{ fontSize: 30, color: 'var(--dark)', margin: '72px 0 24px' }}>Може да харесате и</h2><div className="grid-products">{related.map((r, i) => <ProductCard key={r.id} p={r} i={i} />)}</div></>)}
    </div>
  )
}
