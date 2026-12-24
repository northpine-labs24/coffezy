import Link from 'next/link'
import Bag from '@/components/Bag'
import AddButton from './AddButton'
import { money, KIND } from '@/lib/format'

const BG = ['#F3EDE6', '#F3F1EC', '#F1EDE8']
export type ShopProduct = { id: number; slug: string; name: string; brand: string; category: string; retail_price: number; bag_color: string; top_color: string; image: string | null; badge: string | null; stock: number }
export default function ProductCard({ p, i = 0 }: { p: ShopProduct; i?: number }) {
  return (
    <article className="pcard">
      <Link href={`/product/${p.slug}`} className="img" style={{ background: BG[i % 3] }} aria-label={p.name}>
        {p.badge && <span className="tag">{p.badge}</span>}
        <Bag bag={p.bag_color} top={p.top_color} w={140} image={p.image} alt={p.name} />
      </Link>
      <div className="body">
        <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{p.brand} · {KIND[p.category]}</span>
        <h3><Link href={`/product/${p.slug}`}>{p.name}</Link></h3>
        <div className="foot">
          <span className="price">{Number(p.retail_price) > 0 ? money(p.retail_price) : 'Цена скоро'}</span>
          {Number(p.retail_price) <= 0 ? null : p.stock > 0
            ? <AddButton p={{ product_id: p.id, slug: p.slug, name: p.name, brand: p.brand, size: 1, unit: Number(p.retail_price), bag: p.bag_color, top: p.top_color, image: p.image }} />
            : <span className="badge b-grey">Изчерпан</span>}
        </div>
      </div>
    </article>
  )
}
