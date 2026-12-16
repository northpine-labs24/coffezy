import 'server-only'
import { sql } from './db'

export async function getOrder(id: number) {
  const [o] = await sql`select o.*, c.type as customer_type, c.name as customer_name, c.email as customer_email, c.phone as customer_phone,
      c.company, c.eik, c.has_account, c.newsletter, c.created_at as customer_since,
      (select count(*)::int from orders x where x.customer_id = o.customer_id) as customer_orders,
      (select count(*)::int from orders x where x.customer_id = o.customer_id and x.created_at <= o.created_at) as nth,
      (select coalesce(sum(total), 0) from orders x where x.customer_id = o.customer_id and x.status not in ('cancelled','returned')) as customer_spent
    from orders o join customers c on c.id = o.customer_id where o.id = ${id}`
  if (!o) return null
  const items = await sql`select oi.*, p.bag_color, p.top_color, p.image, p.category from order_items oi left join products p on p.id = oi.product_id where order_id = ${id} order by oi.id`
  const events = await sql`select * from order_events where order_id = ${id} order by created_at, id`
  const previous = await sql`select id, number, created_at, total, status from orders where customer_id = ${o.customer_id} and id <> ${id} order by created_at desc limit 5`
  const [fav] = await sql`select oi.name, sum(oi.qty)::int as q from order_items oi join orders x on x.id = oi.order_id where x.customer_id = ${o.customer_id} group by oi.name order by q desc limit 1`
  const message = events.find(e => e.kind === 'message')
  return { o, items, events, previous, fav, message }
}
export type FullOrder = NonNullable<Awaited<ReturnType<typeof getOrder>>>
