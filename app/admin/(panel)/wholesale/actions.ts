'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser } from '@/lib/auth'
import { sendMail, esc } from '@/lib/mail'
import { money } from '@/lib/format'
import { getRequest } from '@/lib/wholesale'

const rid = z.coerce.number().int().positive()
const log = (id: number, kind: string, text: string, author: string) => sql`insert into request_events (request_id, kind, text, author) values (${id}, ${kind}, ${text}, ${author})`
const done = () => { revalidatePath('/admin/wholesale'); revalidatePath('/admin') }

export async function updateOffer(form: FormData) {
  const u = await requireUser('wholesale')
  const id = rid.parse(form.get('id'))
  const extra = z.coerce.number().min(0).max(50).parse(form.get('extra_discount') || 0)
  const until = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).parse(form.get('valid_until'))
  await sql`update wholesale_requests set extra_discount = ${extra}, valid_until = ${until}, updated_at = now() where id = ${id}`
  await log(id, 'edit', `Допълнителна отстъпка ${extra}% · валидна до ${until}`, u.name)
  done()
}

export async function sendOffer(form: FormData) {
  const u = await requireUser('wholesale')
  const id = rid.parse(form.get('id'))
  const d = await getRequest({ id })
  if (!d) return
  const link = `${process.env.SITE_URL || ''}/offer/${d.r.token}`
  const sent = await sendMail(d.r.email, `Вашата оферта № ${d.r.number} – Coffezy`,
    `<p>Здравейте, ${esc(d.r.contact_name)}!</p><p>Офертата ви е готова: общо ${money(d.totals.total)} с ДДС, валидна до ${new Date(d.r.valid_until).toLocaleDateString('bg-BG')}.</p><p><a href="${link}">Вижте и платете офертата</a></p><p>Екипът на Coffezy</p>`)
  await sql`update wholesale_requests set status = 'sent', updated_at = now() where id = ${id}`
  await log(id, 'email', sent ? `Офертата е изпратена на ${d.r.email}` : `Офертата е маркирана като изпратена (имейлът не е настроен – пратете линка ръчно: ${link})`, u.name)
  done()
}

export async function setRequestStatus(form: FormData) {
  const u = await requireUser('wholesale')
  const id = rid.parse(form.get('id'))
  const status = z.enum(['new', 'personal', 'sent', 'paid', 'rejected']).parse(form.get('status'))
  await sql.begin(async tx => {
    await tx`update wholesale_requests set status = ${status}, updated_at = now() where id = ${id}`
    if (status === 'paid') {
      const [o] = await tx`update orders set payment_status = 'paid', updated_at = now() where wholesale_request_id = ${id} returning id`
      if (o) await tx`insert into order_events (order_id, kind, text, author) values (${o.id}, 'payment', 'Плащането по банков път е получено', ${u.name})`
    }
  })
  await log(id, 'status', { new: 'Върната като нова', personal: 'Персонална оферта', sent: 'Оферта изпратена', paid: 'Плащането е получено', rejected: 'Заявката е отказана' }[status], u.name)
  done()
}

export async function addRequestNote(form: FormData) {
  const u = await requireUser('wholesale')
  const id = rid.parse(form.get('id'))
  const text = z.string().trim().min(1).max(2000).parse(form.get('text'))
  await log(id, 'note', text, u.name)
  done()
}
