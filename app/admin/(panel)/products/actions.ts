'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { requireUser } from '@/lib/auth'

const num = (min = 0, max = 1e6) => z.coerce.number().min(min).max(max)
const Product = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,80}$/, 'Адресът може да съдържа само латински букви, цифри и тире'),
  brand: z.string().trim().max(60),
  category: z.enum(['beans', 'ground', 'capsules', 'tea', 'machines', 'accessories']),
  description: z.string().max(5000),
  image: z.string().trim().max(500).refine(v => v === '' || /^(\/|https:\/\/)/.test(v), 'Снимката трябва да е път от /assets/ или https:// адрес'),
  badge: z.string().trim().max(30),
  bag_color: z.string().regex(/^#[0-9a-fA-F]{6}$/), top_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  retail_price: num(0, 100000), stock: z.coerce.number().int().min(0).max(1e6), low_stock_at: z.coerce.number().int().min(0).max(1e5),
  bundle2_discount: num(0, 90), bundle3_discount: num(0, 90),
  wholesale_min: z.coerce.number().int().min(1).max(1e5), wholesale_step: z.coerce.number().int().min(1).max(1000), personal_offer_over: z.coerce.number().int().min(1).max(1e6)
})

export async function saveProduct(_: unknown, form: FormData): Promise<{ error?: string; ok?: string }> {
  await requireUser('products')
  const id = Number(form.get('id')) || 0
  const parsed = Product.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: parsed.error.issues.map(i => i.message).join(' · ') }
  const p = parsed.data
  const flags = { active: form.get('active') === 'on', wholesale_enabled: form.get('wholesale_enabled') === 'on' }
  if (flags.active && p.retail_price <= 0) return { error: 'Въведете цена, преди да покажете продукта в сайта.' }
  const tiers: { min_qty: number; price: number }[] = []
  for (let i = 0; i < 6; i++) {
    const m = Number(form.get(`tier_min_${i}`)), pr = Number(String(form.get(`tier_price_${i}`) || '').replace(',', '.'))
    if (m > 0 && pr > 0) tiers.push({ min_qty: Math.floor(m), price: Math.round(pr * 100) / 100 })
  }
  tiers.sort((a, b) => a.min_qty - b.min_qty)
  if (flags.wholesale_enabled && tiers.length === 0) return { error: 'За продажба на едро добавете поне едно ценово ниво.' }
  if (tiers.length && tiers[0].min_qty < p.wholesale_min) return { error: 'Първото ниво не може да е под минималното количество.' }
  const data = { ...p, ...flags, image: p.image || null, badge: p.badge || null, updated_at: new Date() }
  let pid = id
  try {
    await sql.begin(async tx => {
      if (id) await tx`update products set ${tx(data)} where id = ${id}`
      else pid = (await tx`insert into products ${tx(data)} returning id`)[0].id
      await tx`delete from product_tiers where product_id = ${pid}`
      for (const t of tiers) await tx`insert into product_tiers (product_id, min_qty, price) values (${pid}, ${t.min_qty}, ${t.price})`
    })
  } catch (e) {
    if (String(e).includes('products_slug_key')) return { error: 'Вече има продукт с този адрес (slug).' }
    throw e
  }
  revalidatePath('/admin/products'); revalidatePath('/', 'layout')
  if (!id) redirect(`/admin/products/${pid}?saved=1`)
  return { ok: 'Запазено.' }
}
