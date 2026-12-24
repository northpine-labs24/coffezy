'use server'
import crypto from 'node:crypto'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { validEik } from '@/lib/eik'
import { productsWithTiers, getRequest } from '@/lib/wholesale'
import { sendMail, esc } from '@/lib/mail'
import { money } from '@/lib/format'
import { round } from '@/lib/pricing'
import { allow, TOO_MANY } from '@/lib/rate-limit'

const Items = z.array(z.object({ product_id: z.number().int().positive(), qty: z.number().int().positive().max(100000) })).min(1).max(40)

async function checkItems(items: z.infer<typeof Items>) {
  const s = await getSettings()
  const ps = Object.fromEntries((await productsWithTiers(items.map(i => i.product_id))).map(p => [p.id, p]))
  for (const i of items) {
    const p = ps[i.product_id]
    if (!p) return 'Някой продукт вече не се продава на едро.'
    if (i.qty < p.wholesale_min) return `Минимумът за „${p.name}“ е ${p.wholesale_min} оп.`
  }
  const sum = items.reduce((a, i) => a + i.qty, 0)
  if (sum < s.wholesale_min_order_qty) return `Минималната поръчка е ${s.wholesale_min_order_qty} опаковки общо (сега ${sum}).`
  return ''
}

const Request = z.object({
  items: Items,
  company: z.string().trim().min(2, 'Въведете името на фирмата').max(120),
  eik: z.string().trim().regex(/^\d{9}(\d{4})?$/, 'ЕИК е 9 или 13 цифри'),
  name: z.string().trim().min(3, 'Въведете вашето име').max(100),
  phone: z.string().trim().min(6, 'Въведете телефон').max(30),
  email: z.string().trim().toLowerCase().email('Въведете валиден имейл').max(160),
  note: z.string().trim().max(1000).optional().default(''),
  consent: z.literal(true, { message: 'Нужно е съгласие за обработка на данните' }),
  website: z.string().max(0).optional()
})

export async function createRequest(raw: z.input<typeof Request>): Promise<{ error?: string }> {
  const p = Request.safeParse(raw)
  if (!p.success) return { error: p.error.issues[0].message }
  const d = p.data
  if (!validEik(d.eik)) return { error: 'ЕИК не е валиден – проверете цифрите.' }
  if (!(await allow('wholesale', 10, 60))) return { error: TOO_MANY }
  const bad = await checkItems(d.items)
  if (bad) return { error: bad }
  const s = await getSettings()
  const ps = Object.fromEntries((await productsWithTiers(d.items.map(i => i.product_id))).map(x => [x.id, x]))
  const personal = d.items.some(i => i.qty > ps[i.product_id].personal_offer_over)
  const token = crypto.randomBytes(24).toString('hex')
  const valid = new Date(Date.now() + s.offer_valid_days * 864e5)
  await sql.begin(async tx => {
    const [c] = await tx`insert into customers (type, name, email, phone, company, eik, eik_verified) values ('business', ${d.name}, ${d.email}, ${d.phone}, ${d.company}, ${d.eik}, true)
      on conflict ((lower(email))) do update set type = 'business', company = excluded.company, eik = excluded.eik, eik_verified = true, phone = excluded.phone returning id`
    const [r] = await tx`insert into wholesale_requests ${tx({ token, customer_id: c.id, status: personal ? 'personal' : 'new', company: d.company, eik: d.eik, eik_valid: true, contact_name: d.name, phone: d.phone, email: d.email, note: d.note || null, valid_until: valid })} returning id`
    for (const i of d.items) await tx`insert into wholesale_items (request_id, product_id, qty) values (${r.id}, ${i.product_id}, ${i.qty})`
    await tx`insert into request_events (request_id, kind, text) values (${r.id}, 'created', 'Заявката е изпратена от сайта')`
  })
  redirect(`/offer/${token}`)
}

const Place = z.object({
  token: z.string().regex(/^[a-f0-9]{48}$/), items: Items,
  delivery_method: z.enum(['econt_office', 'speedy_office', 'address']), city: z.string().trim().min(2).max(80), line: z.string().trim().min(3).max(200),
  invoice_mol: z.string().trim().min(3, 'Въведете МОЛ').max(100), invoice_address: z.string().trim().min(5, 'Въведете адрес на фирмата').max(200)
})

/** Customer confirms the offer: saves the final quantities and creates an order paid by bank transfer. */
export async function placeWholesaleOrder(raw: z.input<typeof Place>): Promise<{ error?: string; token?: string }> {
  const p = Place.safeParse(raw)
  if (!p.success) return { error: p.error.issues[0].message }
  const d = p.data
  const req = await getRequest({ token: d.token })
  if (!req) return { error: 'Офертата не е намерена.' }
  if (req.expired || ['paid', 'rejected', 'expired'].includes(req.r.status)) return { error: 'Тази оферта вече не е активна. Изпратете нова заявка.' }
  if (req.order) return { token: (await sql`select token from orders where id = ${req.order.id}`)[0].token }
  const bad = await checkItems(d.items)
  if (bad) return { error: bad }
  const allowed = new Set(req.lines.map(l => l.product_id))
  if (d.items.some(i => !allowed.has(i.product_id))) return { error: 'Продуктите не съвпадат с офертата.' }
  const token = crypto.randomBytes(24).toString('hex')
  const order = await sql.begin(async tx => {
    await tx`delete from wholesale_items where request_id = ${req.r.id}`
    for (const i of d.items) await tx`insert into wholesale_items (request_id, product_id, qty) values (${req.r.id}, ${i.product_id}, ${i.qty})`
    return { id: 0 }
  }).then(async () => {
    const fresh = (await getRequest({ id: req.r.id }))!
    const t = fresh.totals
    return sql.begin(async tx => {
      await tx`insert into addresses (customer_id, kind, city, line) values (${req.r.customer_id}, ${d.delivery_method}, ${d.city}, ${d.line}) on conflict (customer_id, kind, city, line) do update set used_count = addresses.used_count + 1, last_used_at = now()`
      const [o] = await tx`insert into orders ${tx({
        token, customer_id: req.r.customer_id, type: 'wholesale', payment_method: 'bank', delivery_method: d.delivery_method, delivery_city: d.city, delivery_line: d.line,
        recipient_name: req.r.contact_name, recipient_phone: req.r.phone, email: req.r.email, customer_note: req.r.note,
        invoice_requested: true, invoice_company: req.r.company, invoice_eik: req.r.eik, invoice_mol: d.invoice_mol, invoice_address: d.invoice_address,
        subtotal: t.subtotal, discount: round(t.extra), vat: t.vat, total: t.total, wholesale_request_id: req.r.id
      })} returning id, number`
      for (const l of t.lines) {
        await tx`insert into order_items (order_id, product_id, name, brand, variant, qty, unit_price, line_total) values (${o.id}, ${l.product_id}, ${l.name}, ${l.brand}, ${'едро · ниво ' + l.level}, ${l.qty}, ${l.unit}, ${l.line})`
        const [st] = await tx`select stock from products where id = ${l.product_id}`
        if (st.stock < l.qty) await tx`insert into order_events (order_id, kind, text) values (${o.id}, 'note', ${`Внимание: наличността на „${l.name}“ е ${st.stock} бр., поръчани ${l.qty}`})`
        await tx`update products set stock = greatest(stock - ${l.qty}, 0) where id = ${l.product_id}`
      }
      await tx`insert into order_events (order_id, kind, text) values (${o.id}, 'created', ${'Поръчка от оферта № ' + req.r.number})`
      if (req.r.note) await tx`insert into order_events (order_id, kind, text) values (${o.id}, 'message', ${req.r.note})`
      await tx`update wholesale_requests set status = 'sent', updated_at = now() where id = ${req.r.id}`
      await tx`insert into request_events (request_id, kind, text) values (${req.r.id}, 'order', ${'Клиентът потвърди офертата – поръчка № ' + o.number + ', чака банков превод'})`
      return o
    })
  })
  await sendMail(req.r.email, `Поръчка № ${order.number} – данни за плащане`, `<p>Благодарим, ${esc(req.r.contact_name)}!</p><p>Поръчка № ${order.number}. <a href="${process.env.SITE_URL || ''}/order/${token}">Данни за банков превод</a>.</p>`)
  return { token }
}

export async function requestPersonal(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return
  const [r] = await sql`update wholesale_requests set status = 'personal', updated_at = now() where token = ${token} and status in ('new','sent') returning id`
  if (r) await sql`insert into request_events (request_id, kind, text) values (${r.id}, 'personal', 'Клиентът поиска персонална оферта')`
}

export async function emailOffer(token: string): Promise<{ ok: boolean }> {
  const req = /^[a-f0-9]{48}$/.test(token) ? await getRequest({ token }) : null
  if (!req || !(await allow('email-offer', 5, 60))) return { ok: false }
  const ok = await sendMail(req.r.email, `Вашата оферта № ${req.r.number} – Coffezy`, `<p>Офертата ви: ${money(req.totals.total)} с ДДС. <a href="${process.env.SITE_URL || ''}/offer/${token}">Отворете я тук</a>.</p>`)
  await sql`insert into request_events (request_id, kind, text) values (${req.r.id}, 'email', ${ok ? 'Офертата е изпратена на имейла на клиента' : 'Клиентът поиска офертата по имейл (имейлът не е настроен)'})`
  return { ok }
}
