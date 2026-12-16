import 'server-only'
import crypto from 'node:crypto'
import { sql } from './db'
import { SCHEMA } from '@/db/schema'

const DEFAULTS: Record<string, unknown> = {
  free_delivery_over: 60, office_delivery_fee: 4.9, address_delivery_fee: 6.9, cod_fee: 2.5,
  wholesale_min_order_qty: 20, offer_valid_days: 7, reminder_hours: 24, phone_required_for_delivery: true,
  bank_details: { iban: '[IBAN]', bank: '[Банка]', holder: 'Coffezy [ООД]' }, shop_email: '[имейл на магазина]', shop_phone: '[телефон]'
}
type Seed = [string, string, string, string, number, string, string, string | null, number, boolean, [number, number][]]
const CATALOGUE: Seed[] = [
  ['espresso-blend-1kg', 'Еспресо бленд, 1 кг', 'Lavazza', 'beans', 24.9, '#6E3A2B', '#3E1E16', 'Ново', 48, true, [[6, 18.9], [24, 17.4], [60, 15.9]]],
  ['arabica-100-250g', 'Арабика 100%, 250 г', 'illy', 'ground', 8.9, '#B9B4A3', '#6F6B57', 'Бестселър', 120, false, []],
  ['capsules-lungo-10', 'Капсули Лунго, 10 бр.', 'Lavazza', 'capsules', 4.9, '#5A4A47', '#2B1D1B', 'Промо', 40, true, [[10, 3.6], [40, 3.3], [100, 3.0]]],
  ['crema-blend-1kg', 'Крема бленд, 1 кг', 'Segafredo', 'beans', 22.9, '#C9A99D', '#8E4E3C', 'Ново', 30, true, [[6, 17.5], [24, 16.2], [60, 14.9]]],
  ['decaf-250g', 'Декафеинизирано, 250 г', 'Jacobs', 'ground', 7.9, '#8C7B6B', '#4A3F36', 'Без кофеин', 35, false, []],
  ['capsules-ristretto-10', 'Капсули Ристрето, 10 бр.', 'Lavazza', 'capsules', 4.9, '#A0522D', '#5A2C20', 'Ново', 60, true, [[10, 3.6], [40, 3.3], [100, 3.0]]],
  ['filter-arabica-500g', 'Арабика за филтър, 500 г', 'Davidoff', 'ground', 12.9, '#D8C7A8', '#8A7656', 'Бестселър', 25, false, []],
  ['espresso-intenso-1kg', 'Еспресо Интензо, 1 кг', 'Lavazza', 'beans', 26.9, '#2E2724', '#120E0C', 'Промо', 35, true, [[6, 20.4], [24, 18.9], [60, 17.3]]],
  ['espresso-cups-2', 'Чаши за еспресо, 2 бр.', 'Coffezy', 'accessories', 14.9, '#E5DDD3', '#A0522D', null, 30, false, []]
]

async function run() {
  await sql.begin(async tx => {
    await tx`select pg_advisory_xact_lock(724519)` // one instance at a time
    await tx.unsafe(SCHEMA)
    for (const [key, value] of Object.entries(DEFAULTS)) await tx`insert into settings (key, value) values (${key}, ${tx.json(value as never)}) on conflict (key) do nothing`
    await tx`insert into settings (key, value) values ('auth_secret', ${tx.json(crypto.randomBytes(48).toString('hex'))}) on conflict (key) do nothing`
    const [{ n }] = await tx`select count(*)::int as n from products`
    if (n === 0) for (const [slug, name, brand, category, price, bag, top, badge, stock, ws, tiers] of CATALOGUE) {
      const [{ id }] = await tx`insert into products (slug, name, brand, category, retail_price, bag_color, top_color, badge, stock, wholesale_enabled, wholesale_min, bundle2_discount, bundle3_discount, description)
        values (${slug}, ${name}, ${brand}, ${category}, ${price}, ${bag}, ${top}, ${badge}, ${stock}, ${ws}, ${category === 'capsules' ? 10 : 6}, 5, 10, 'Опишете вкуса, произхода и за каква машина е подходящо.') returning id`
      for (const [min, p] of tiers) await tx`insert into product_tiers (product_id, min_qty, price) values (${id}, ${min}, ${p})`
    }
  })
}

const g = globalThis as unknown as { __czBoot?: Promise<void> }
/** Creates tables, default settings, the session secret and a starting catalogue the first time the site runs. */
export function ensureSetup() {
  if (!g.__czBoot) g.__czBoot = run().catch(e => { g.__czBoot = undefined; throw e })
  return g.__czBoot
}
