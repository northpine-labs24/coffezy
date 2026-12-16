import 'server-only'
import { sql } from './db'
import { wholesaleTotals, type Tier } from './pricing'

export async function productsWithTiers(ids?: number[]) {
  const rows = await sql`select p.id, p.slug, p.name, p.brand, p.category, p.bag_color, p.top_color, p.image, p.wholesale_min, p.wholesale_step, p.personal_offer_over,
      coalesce((select json_agg(json_build_object('min_qty', t.min_qty, 'price', t.price) order by t.min_qty) from product_tiers t where t.product_id = p.id), '[]') as tiers
    from products p where p.active and p.wholesale_enabled ${ids ? sql`and p.id = any(${ids})` : sql``} order by p.category, p.name`
  type WP = { id: number; slug: string; name: string; brand: string; category: string; bag_color: string; top_color: string; image: string | null; wholesale_min: number; wholesale_step: number; personal_offer_over: number; tiers: Tier[] }
  return rows.map(r => ({ ...(r as unknown as WP), tiers: (r.tiers as Tier[]).map(t => ({ min_qty: Number(t.min_qty), price: Number(t.price) })) }))
}

export async function getRequest(where: { id?: number; token?: string }) {
  const [r] = where.id
    ? await sql`select * from wholesale_requests where id = ${where.id}`
    : await sql`select * from wholesale_requests where token = ${where.token || ''}`
  if (!r) return null
  const items = await sql<{ product_id: number; qty: number }[]>`select product_id, qty from wholesale_items where request_id = ${r.id} order by id`
  const products = await productsWithTiers(items.map(i => i.product_id))
  const byId = Object.fromEntries(products.map(p => [p.id, p]))
  const lines = items.filter(i => byId[i.product_id]).map(i => ({ ...byId[i.product_id], product_id: i.product_id, qty: i.qty }))
  const totals = wholesaleTotals(lines, Number(r.extra_discount))
  const personal = lines.some(l => l.qty > l.personal_offer_over)
  const [order] = await sql`select id, number, payment_status, status from orders where wholesale_request_id = ${r.id} order by id desc limit 1`
  const events = await sql`select * from request_events where request_id = ${r.id} order by created_at, id`
  const expired = new Date(r.valid_until) < new Date(new Date().toDateString())
  return { r, lines, totals, personal, order, events, expired }
}
