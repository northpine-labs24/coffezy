import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'
import ProductForm from '../ProductForm'

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireUser('products')
  const { id } = await params
  const saved = (await searchParams).saved
  const isNew = id === 'new'
  const blank = { category: 'beans', bag_color: '#6E3A2B', top_color: '#3E1E16', stock: 0, low_stock_at: 10, bundle2_discount: 5, bundle3_discount: 10, wholesale_min: 6, wholesale_step: 1, personal_offer_over: 200, active: true }
  const [p]: Record<string, any>[] = isNew ? [blank] : Number.isInteger(Number(id)) ? await sql`select * from products where id = ${Number(id)}` : []
  if (!p) notFound()
  const tiers = isNew ? [] : await sql<{ min_qty: number; price: number }[]>`select min_qty, price from product_tiers where product_id = ${Number(id)} order by min_qty`
  return (
    <>
      <div className="faint" style={{ fontSize: 13, marginBottom: 6 }}><Link href="/admin/products">Продукти</Link> / {isNew ? 'Нов продукт' : p.name}</div>
      <div className="adm-top"><h1 style={{ flex: 1 }}>{isNew ? 'Нов продукт' : p.name}</h1>{!isNew && p.active && <a className="btn btn-outline btn-sm" href={`/product/${p.slug}`} target="_blank">Преглед в сайта</a>}</div>
      {saved && <div className="alert alert-ok" style={{ marginBottom: 14 }}>Продуктът е създаден.</div>}
      <ProductForm p={p} tiers={tiers} />
    </>
  )
}
