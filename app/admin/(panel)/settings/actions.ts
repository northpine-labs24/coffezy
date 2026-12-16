'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser } from '@/lib/auth'

const n = (max: number) => z.coerce.number().min(0).max(max)
export async function saveSettings(form: FormData) {
  await requireUser('settings')
  const s = z.object({
    free_delivery_over: n(10000), office_delivery_fee: n(1000), address_delivery_fee: n(1000), cod_fee: n(1000),
    wholesale_min_order_qty: z.coerce.number().int().min(1).max(100000), offer_valid_days: z.coerce.number().int().min(1).max(90), reminder_hours: z.coerce.number().int().min(1).max(720),
    shop_email: z.string().trim().max(120), shop_phone: z.string().trim().max(40), iban: z.string().trim().max(40), bank: z.string().trim().max(80), holder: z.string().trim().max(120)
  }).parse(Object.fromEntries(form))
  const values: Record<string, unknown> = {
    free_delivery_over: s.free_delivery_over, office_delivery_fee: s.office_delivery_fee, address_delivery_fee: s.address_delivery_fee, cod_fee: s.cod_fee,
    wholesale_min_order_qty: s.wholesale_min_order_qty, offer_valid_days: s.offer_valid_days, reminder_hours: s.reminder_hours,
    shop_email: s.shop_email, shop_phone: s.shop_phone, phone_required_for_delivery: form.get('phone_required_for_delivery') === 'on',
    bank_details: { iban: s.iban, bank: s.bank, holder: s.holder }
  }
  for (const [key, value] of Object.entries(values)) await sql`insert into settings (key, value) values (${key}, ${sql.json(value as never)}) on conflict (key) do update set value = excluded.value`
  revalidatePath('/', 'layout')
  redirect('/admin/settings?ok=1')
}

const PW = z.string().min(10, 'Паролата трябва да е поне 10 символа').max(200)
export async function addUser(form: FormData) {
  await requireUser('settings')
  const p = z.object({ email: z.string().trim().toLowerCase().email(), name: z.string().trim().min(2).max(80), role: z.enum(['admin', 'warehouse', 'sales']), password: PW }).safeParse(Object.fromEntries(form))
  if (!p.success) redirect('/admin/settings?err=' + encodeURIComponent(p.error.issues[0].message))
  const hash = await bcrypt.hash(p.data.password, 12)
  try { await sql`insert into users (email, name, role, password_hash) values (${p.data.email}, ${p.data.name}, ${p.data.role}, ${hash})` }
  catch { redirect('/admin/settings?err=' + encodeURIComponent('Вече има потребител с този имейл.')) }
  redirect('/admin/settings?ok=user')
}

export async function toggleUser(form: FormData) {
  const me = await requireUser('settings')
  const id = z.coerce.number().int().parse(form.get('id'))
  if (id === me.id) redirect('/admin/settings?err=' + encodeURIComponent('Не можете да деактивирате себе си.'))
  // Deactivating also signs the person out everywhere (token_version changes).
  await sql`update users set active = not active, token_version = token_version + 1 where id = ${id}`
  revalidatePath('/admin/settings')
}

export async function resetUserPassword(form: FormData) {
  await requireUser('settings')
  const id = z.coerce.number().int().parse(form.get('id'))
  const pw = PW.safeParse(form.get('password'))
  if (!pw.success) redirect('/admin/settings?err=' + encodeURIComponent(pw.error.issues[0].message))
  await sql`update users set password_hash = ${await bcrypt.hash(pw.data, 12)}, token_version = token_version + 1, failed_logins = 0, locked_until = null where id = ${id}`
  redirect('/admin/settings?ok=pw')
}
