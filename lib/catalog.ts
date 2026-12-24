import 'server-only'
import { ensureSetup } from './bootstrap'
import { sql } from './db'
import type { ShopProduct } from '@/components/shop/ProductCard'

export async function listProducts(opts: { cat?: string; q?: string; limit?: number } = {}) {
  await ensureSetup()
  const q = (opts.q || '').trim().slice(0, 80), like = `%${q}%`
  return sql<ShopProduct[]>`select id, slug, name, brand, category, retail_price, bag_color, top_color, image, badge, stock from products
    where active and (${opts.cat || ''} = '' or category = ${opts.cat || ''}) and (${q} = '' or name ilike ${like} or brand ilike ${like})
    order by (retail_price > 0) desc, created_at desc, id limit ${opts.limit || 200}`
}
export async function brands() {
  return (await sql`select distinct brand from products where active and brand <> '' and brand <> 'Coffezy' order by brand`).map(r => r.brand as string)
}
