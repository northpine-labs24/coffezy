'use server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser } from '@/lib/auth'

export async function saveCustomer(form: FormData) {
  await requireUser('customers')
  const id = z.coerce.number().int().positive().parse(form.get('id'))
  const note = z.string().max(2000).parse(form.get('internal_note') || '')
  const group = z.string().trim().max(60).parse(form.get('price_group') || 'Стандартни нива')
  await sql`update customers set internal_note = ${note || null}, price_group = ${group} where id = ${id}`
  revalidatePath(`/admin/customers/${id}`)
}
