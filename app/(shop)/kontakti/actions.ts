'use server'
import crypto from 'node:crypto'
import { z } from 'zod'
import { getSettings } from '@/lib/settings'
import { filled } from '@/lib/filled'
import { sendMail, esc } from '@/lib/mail'
import { allow, TOO_MANY } from '@/lib/rate-limit'
import { TOPICS, type ContactState } from '@/lib/contact'

const FIELDS = ['topic', 'order', 'company', 'name', 'email', 'phone', 'message', 'agree'] as const

const schema = z.object({
  topic: z.enum(['order', 'product', 'b2b', 'other']),
  order: z.string().trim().max(60),
  company: z.string().trim().max(120),
  name: z.string().trim().min(2, 'Напишете името си.').max(120),
  email: z.string().trim().email('Напишете имейл, за да ви отговорим.').max(160),
  phone: z.string().trim().max(40),
  message: z.string().trim().min(10, 'Напишете поне няколко думи.').max(1000),
  agree: z.literal('on')
})

export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(FIELDS.map(k => [k, String(form.get(k) ?? '')])) as Record<string, string>
  const keep = { ...raw, agree: '' }
  const p = schema.safeParse(raw)
  if (!p.success) return { error: p.error.issues[0]?.message || 'Проверете полетата в формата.', fields: keep }
  if (!(await allow('contact', 5, 60))) return { error: TOO_MANY, fields: keep }

  const to = filled((await getSettings()).shop_email)
  if (!to) return { error: 'Формата временно не е налична. Моля, пишете ни директно.', fields: keep }

  const d = p.data
  const ticket = 'K-' + crypto.randomBytes(3).toString('hex').toUpperCase()
  const topic = TOPICS[d.topic]
  const rows = [
    ['Номер', ticket], ['Тема', topic], ['Име', d.name], ['Имейл', d.email],
    ['Телефон', d.phone || '—'], ['Поръчка', d.order || '—'], ['Фирма', d.company || '—']
  ]
  const html = `<table>${rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('')}</table>` +
    `<p style="white-space:pre-wrap">${esc(d.message)}</p>`
  const sent = await sendMail(to, `Запитване ${ticket}: ${topic}`, html)
  if (!sent) return { error: `Съобщението не можа да се изпрати. Моля, пишете ни на ${to}.`, fields: keep }

  return { ok: true, ticket, email: d.email, topic }
}
