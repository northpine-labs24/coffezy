'use server'
import crypto from 'node:crypto'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { bundleDiscount, bundlePrice, deliveryFee, round } from '@/lib/pricing'
import { validEik } from '@/lib/eik'
import { sendMail, esc } from '@/lib/mail'
import { money } from '@/lib/format'
import { allow, TOO_MANY } from '@/lib/rate-limit'
import { filled } from '@/lib/filled'

class OutOfStock extends Error {}

const Input = z.object({
  lines: z.array(z.object({ product_id: z.number().int().positive(), size: z.number().int().min(1).max(3), count: z.number().int().min(1).max(99) })).min(1).max(50),
  name: z.string().trim().min(3, 'Въведете име и фамилия').max(100),
  email: z.string().trim().toLowerCase().email('Въведете валиден имейл').max(160),
  phone: z.string().trim().max(30).regex(/^[+\d\s()-]*$/, 'Невалиден телефон'),
  delivery_method: z.enum(['econt_office', 'speedy_office', 'address']),
  city: z.string().trim().min(2, 'Въведете град').max(80),
  line: z.string().trim().min(3, 'Въведете офис или адрес').max(200),
  payment_method: z.enum(['cod', 'bank']),
  note: z.string().trim().max(1000).optional().default(''),
  invoice: z.boolean(),
  invoice_company: z.string().trim().max(120).optional().default(''),
  invoice_eik: z.string().trim().max(20).optional().default(''),
  invoice_mol: z.string().trim().max(100).optional().default(''),
  invoice_address: z.string().trim().max(200).optional().default(''),
  terms: z.literal(true, { message: 'Трябва да приемете общите условия' }),
  website: z.string().max(0).optional() // honeypot: must stay empty
})
export type CheckoutInput = z.input<typeof Input>

export async function createOrder(raw: CheckoutInput): Promise<{ error?: string; token?: string }> {
  const parsed = Input.safeParse(raw)
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const d = parsed.data
  if (!(await allow('order', 10, 60))) return { error: TOO_MANY }
  const s = await getSettings()
  if (d.payment_method === 'bank' && !filled(s.bank_details?.iban)) return { error: 'Банковият превод още не е наличен. Изберете наложен платеж.' }
  if (s.phone_required_for_delivery && d.phone.replace(/\D/g, '').length < 8) return { error: 'Куриерът изисква телефон за доставка.' }
  if (d.invoice && (!d.invoice_company || !validEik(d.invoice_eik) || !d.invoice_mol || !d.invoice_address)) return { error: 'Попълнете данните за фактура с валиден ЕИК.' }
  const ids = [...new Set(d.lines.map(l => l.product_id))]
  const products = Object.fromEntries((await sql`select * from products where id = any(${ids}) and active`).map(p => [p.id, p]))
  const items: { p: Record<string, any>; qty: number; unit: number; line: number; variant: string | null; packs: number }[] = []
  for (const l of d.lines) {
    const p = products[l.product_id]
    if (!p) return { error: 'Някой от продуктите вече не се предлага. Обновете количката.' }
    if (Number(p.retail_price) <= 0) return { error: `„${p.name}“ още няма цена и не може да се поръча.` }
    if (p.stock < l.size * l.count) return { error: `Няма достатъчна наличност от „${p.name}“ (остават ${p.stock}).` }
    const unit = bundlePrice(Number(p.retail_price), bundleDiscount(p as never, l.size), l.size)
    items.push({ p, qty: l.count, unit, line: round(unit * l.count), variant: l.size > 1 ? `пакет ${l.size} бр.` : null, packs: l.size * l.count })
  }
  const subtotal = round(items.reduce((s2, i) => s2 + i.line, 0))
  const fee = deliveryFee(s, d.delivery_method, subtotal)
  const cod = d.payment_method === 'cod' ? Number(s.cod_fee) : 0
  const total = round(subtotal + fee + cod)
  const token = crypto.randomBytes(24).toString('hex')
  const order = await sql.begin(async tx => {
    const [c] = await tx`insert into customers (name, email, phone) values (${d.name}, ${d.email}, ${d.phone || null})
      on conflict ((lower(email))) do update set name = case when customers.type = 'retail' then excluded.name else customers.name end, phone = coalesce(excluded.phone, customers.phone) returning id`
    await tx`insert into addresses (customer_id, kind, city, line) values (${c.id}, ${d.delivery_method}, ${d.city}, ${d.line})
      on conflict (customer_id, kind, city, line) do update set used_count = addresses.used_count + 1, last_used_at = now()`
    const [o] = await tx`insert into orders ${tx({
      token, customer_id: c.id, payment_method: d.payment_method, delivery_method: d.delivery_method, delivery_city: d.city, delivery_line: d.line,
      recipient_name: d.name, recipient_phone: d.phone || null, email: d.email, customer_note: d.note || null, invoice_requested: d.invoice,
      invoice_company: d.invoice ? d.invoice_company : null, invoice_eik: d.invoice ? d.invoice_eik : null, invoice_mol: d.invoice ? d.invoice_mol : null, invoice_address: d.invoice ? d.invoice_address : null,
      subtotal, delivery_fee: fee, cod_fee: cod, total
    })} returning id, number`
    for (const i of items) {
      await tx`insert into order_items (order_id, product_id, name, brand, variant, qty, unit_price, line_total) values (${o.id}, ${i.p.id}, ${i.p.name}, ${i.p.brand}, ${i.variant}, ${i.qty}, ${i.unit}, ${i.line})`
      // Checked again here, so two customers cannot buy the last pack at the same time.
      const left = await tx`update products set stock = stock - ${i.packs} where id = ${i.p.id} and stock >= ${i.packs} returning id`
      if (!left.length) throw new OutOfStock(i.p.name)
    }
    await tx`insert into order_events (order_id, kind, text) values (${o.id}, 'created', 'Поръчката е направена')`
    if (d.note) await tx`insert into order_events (order_id, kind, text) values (${o.id}, 'message', ${d.note})`
    return o
  }).catch(e => { if (e instanceof OutOfStock) return null; throw e })
  if (!order) return { error: 'Някой от продуктите току-що свърши. Обновете количката.' }
  const sent = await sendMail(d.email, `Поръчка № ${order.number} е приета – Coffezy`,
    `<p>Здравейте, ${esc(d.name)}!</p><p>Получихме поръчка № ${order.number} на стойност ${money(total)}.</p><p><a href="${process.env.SITE_URL || ''}/order/${token}">Вижте поръчката</a></p>`)
  if (sent) await sql`insert into order_events (order_id, kind, text) values (${order.id}, 'email', ${'Потвърждение до ' + d.email})`
  return { token }
}
