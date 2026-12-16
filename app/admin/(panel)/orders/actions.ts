'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { sendMail, esc } from '@/lib/mail'
import { STATUS } from '@/lib/format'

const id = z.coerce.number().int().positive()
const done = (oid: number) => { revalidatePath(`/admin/orders/${oid}`); revalidatePath('/admin/orders'); revalidatePath('/admin') }

export async function setStatus(form: FormData) {
  const u = await requireUser('orders')
  const oid = id.parse(form.get('id'))
  const status = z.enum(['new', 'processing', 'shipped', 'delivered', 'returned', 'cancelled']).parse(form.get('status'))
  await sql.begin(async tx => {
    await tx`update orders set status = ${status}, updated_at = now() where id = ${oid}`
    await tx`insert into order_events (order_id, kind, text, author) values (${oid}, 'status', ${'Статус: ' + STATUS[status][0]}, ${u.name})`
  })
  done(oid)
}

export async function setTracking(form: FormData) {
  const u = await requireUser('orders')
  const oid = id.parse(form.get('id'))
  const tracking = z.string().trim().min(3).max(60).parse(form.get('tracking'))
  await sql.begin(async tx => {
    await tx`update orders set tracking_number = ${tracking}, status = case when status in ('new','processing') then 'shipped' else status end, updated_at = now() where id = ${oid}`
    await tx`insert into order_events (order_id, kind, text, author) values (${oid}, 'shipment', ${'Товарителница № ' + tracking}, ${u.name})`
  })
  done(oid)
}

export async function setPayment(form: FormData) {
  const u = await requireUser('orders')
  const oid = id.parse(form.get('id'))
  const ps = z.enum(['pending', 'paid', 'refunded']).parse(form.get('payment_status'))
  const label = { pending: 'Плащането е отбелязано като чакащо', paid: 'Плащането е отбелязано като получено', refunded: 'Сумата е възстановена' }[ps]
  await sql.begin(async tx => {
    await tx`update orders set payment_status = ${ps}, updated_at = now() where id = ${oid}`
    await tx`insert into order_events (order_id, kind, text, author) values (${oid}, 'payment', ${label}, ${u.name})`
  })
  done(oid)
}

/** Internal note (team only) or a reply e-mailed to the customer. */
export async function replyToCustomer(form: FormData) { form.set('mode', 'reply'); return addNote(form) }

export async function addNote(form: FormData) {
  const u = await requireUser('orders')
  const oid = id.parse(form.get('id'))
  const text = z.string().trim().min(1).max(2000).parse(form.get('text'))
  const toCustomer = form.get('mode') === 'reply'
  let kind: 'note' | 'reply' = 'note', suffix = ''
  if (toCustomer) {
    const [o] = await sql`select number, email from orders where id = ${oid}`
    const sent = await sendMail(o.email, `Поръчка № ${o.number} – Coffezy`, `<p>${esc(text).replace(/\n/g, '<br>')}</p><p>Екипът на Coffezy</p>`)
    kind = 'reply'; suffix = sent ? '' : ' (имейлът не е настроен – не е изпратен)'
  }
  await sql`insert into order_events (order_id, kind, text, author) values (${oid}, ${kind}, ${text + suffix}, ${u.name})`
  done(oid)
}
