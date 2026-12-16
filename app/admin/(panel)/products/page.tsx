import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import { money, CATEGORY } from '@/lib/format'
import { Top, Badge } from '@/components/admin/ui'
import Bag from '@/components/Bag'
import Icon from '@/components/Icon'

export default async function Products({ searchParams }: { searchParams: Promise<{ cat?: string; q?: string; stock?: string }> }) {
  await requireUser('products')
  const sp = await searchParams
  const cat = sp.cat && CATEGORY[sp.cat] ? sp.cat : ''
  const q = (sp.q || '').trim().slice(0, 80), like = `%${q}%`
  const low = sp.stock === 'low'
  const rows = await sql`select p.*, (select min(min_qty) from product_tiers t where t.product_id = p.id) as tier_min
    from products p where (${cat} = '' or category = ${cat}) and (${q} = '' or name ilike ${like} or brand ilike ${like})
    and (${!low} or stock <= low_stock_at) order by active desc, name`
  const [{ n, brands }] = await sql`select count(*)::int as n, count(distinct brand)::int as brands from products`
  return (
    <>
      <Top title="Продукти" sub={`${n} продукта · ${brands} марки`} q={{ action: '/admin/products', value: q }}>
        <Link href="/admin/products/new" className="btn btn-green btn-sm"><Icon name="plus" size={16} />Нов продукт</Link>
      </Top>
      <div className="row" style={{ marginBottom: 14, flexWrap: 'wrap' }}>
        <nav className="tabs">
          <Link href="/admin/products" className={!cat && !low ? 'on' : ''}>Всички</Link>
          {Object.entries(CATEGORY).map(([k, l]) => <Link key={k} href={`/admin/products?cat=${k}`} className={cat === k ? 'on' : ''}>{l}</Link>)}
        </nav>
        <Link href={low ? '/admin/products' : '/admin/products?stock=low'} className="chip" style={low ? { background: 'var(--dark)', color: '#fff' } : {}}><Icon name="alert" size={15} />Ниска наличност</Link>
      </div>
      <div className="tbl"><table>
        <thead><tr><th>Продукт</th><th>Категория</th><th>Цена дребно</th><th>Наличност</th><th>За едро</th><th>Статус</th></tr></thead>
        <tbody>{rows.map(p => (
          <tr key={p.id} className="click">
            <td><Link href={`/admin/products/${p.id}`} className="row rowlink" style={{ display: 'flex' }}>
              <span className="thumb" style={{ width: 46, height: 46 }}><Bag bag={p.bag_color} top={p.top_color} w={22} image={p.image} /></span>
              <span><strong>{p.name}</strong><span className="faint" style={{ display: 'block', fontSize: 12 }}>{p.brand}</span></span>
            </Link></td>
            <td>{CATEGORY[p.category]}</td><td>{money(p.retail_price)}</td>
            <td>{p.stock === 0 ? <span className="faint">Изчерпан</span> : p.stock <= p.low_stock_at ? <strong style={{ color: '#A33A22' }}>{p.stock} бр. · ниска</strong> : `${p.stock} бр.`}</td>
            <td>{p.wholesale_enabled ? <Badge kind="brown">Да · от {p.wholesale_min} оп.</Badge> : <span className="faint">—</span>}</td>
            <td>{p.active ? <Badge kind="green">Активен</Badge> : <Badge kind="grey">Скрит</Badge>}</td>
          </tr>))}
        </tbody>
      </table></div>
    </>
  )
}
