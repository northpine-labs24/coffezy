import 'server-only'
import crypto from 'node:crypto'
import { sql } from './db'
import { SCHEMA } from '@/db/schema'
import CATALOGUE from './catalogue.json'

const DEFAULTS: Record<string, unknown> = {
  free_delivery_over: 60, office_delivery_fee: 4.9, address_delivery_fee: 6.9, cod_fee: 2.5,
  wholesale_min_order_qty: 20, offer_valid_days: 7, reminder_hours: 24, phone_required_for_delivery: true,
  bank_details: { iban: '[IBAN]', bank: '[Банка]', holder: 'Coffezy [ООД]' }, shop_email: '[имейл на магазина]', shop_phone: '[телефон]'
}
/** Products whose photos are high-resolution originals. All others use the drawn bag. */
const HIRES_IMAGES = ['lavazza-qualita-oro-30-kapsuli', 'lavazza-qualita-rossa-80-kapsuli', 'lavazza-blue-capri-espresso-100-kapsuli', 'lavazza-tales-of-napoli-10-kapsuli', 'lavazza-a-modo-mio-qualita-oro-16-kapsuli', 'lavazza-a-modo-mio-qualita-oro-maxi-36-kapsuli', 'lavazza-a-modo-mio-lungo-dolce-16-kapsuli', 'lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli', 'lavazza-a-modo-mio-intenso-16-kapsuli', 'lavazza-a-modo-mio-divino-16-kapsuli', 'lavazza-a-modo-mio-intenso-maxi-36-kapsuli', 'lavazza-a-modo-mio-intenso-maxi-54-kapsuli']
async function run() {
  await sql.begin(async tx => {
    await tx`select pg_advisory_xact_lock(724519)` // one instance at a time
    await tx.unsafe(SCHEMA)
    for (const [key, value] of Object.entries(DEFAULTS)) await tx`insert into settings (key, value) values (${key}, ${tx.json(value as never)}) on conflict (key) do nothing`
    await tx`insert into settings (key, value) values ('auth_secret', ${tx.json(crypto.randomBytes(48).toString('hex'))}) on conflict (key) do nothing`
    const [{ n }] = await tx`select count(*)::int as n from products`
    // The real catalogue has no prices or stock yet. A product without a price can be seen ("Цена скоро") but not bought.
    if (n === 0) for (const p of CATALOGUE) await tx`insert into products (slug, name, brand, category, image, badge, description, retail_price, stock, active)
      values (${p.slug}, ${p.name}, ${p.brand}, ${p.category}, ${p.image}, ${p.badge}, ${p.description}, 0, 0, true)`
    // Once: show the whole catalogue, which was first loaded hidden.
    const once = await tx`insert into settings (key, value) values ('migrated_visible', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (once.length) for (const p of CATALOGUE) await tx`update products set active = true, description = ${p.description} where slug = ${p.slug} and retail_price = 0`
    // Once: products with only small supplier thumbnails show the drawn bag until real photos arrive.
    const imgOnce = await tx`insert into settings (key, value) values ('migrated_images_v1', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (imgOnce.length) await tx`update products set image = null where not (slug = any(${HIRES_IMAGES}))`
    // Once more: the A Modo Mio Qualità Oro 16 photo from the original file.
    const img2 = await tx`insert into settings (key, value) values ('migrated_images_v2', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (img2.length) await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-qualita-oro-16-kapsuli.webp' where slug = 'lavazza-a-modo-mio-qualita-oro-16-kapsuli'`
    // And the Oro 36 Maxi photo.
    const img3 = await tx`insert into settings (key, value) values ('migrated_images_v3', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (img3.length) await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-qualita-oro-maxi-36-kapsuli.webp' where slug = 'lavazza-a-modo-mio-qualita-oro-maxi-36-kapsuli'`
    // And the Lungo Dolce photos (16 and the new Maxi 36 product).
    const img4 = await tx`insert into settings (key, value) values ('migrated_images_v4', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (img4.length) {
      await tx`insert into products (slug, name, brand, category, image, badge, description, retail_price, stock, active)
        select 'lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli', 'Lavazza A Modo Mio Lungo Dolce Maxi – 36 капсули', 'Lavazza', 'capsules',
          '/assets/produkti/lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli.webp', null, 'Опаковка: 36 капсули\nСъвместимост: Lavazza A Modo Mio', 0, 0, true
        where not exists (select 1 from products where slug = 'lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli')`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-lungo-dolce-16-kapsuli.webp' where slug = 'lavazza-a-modo-mio-lungo-dolce-16-kapsuli'`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli.webp' where slug = 'lavazza-a-modo-mio-lungo-dolce-maxi-36-kapsuli'`
    }
    // Fifth step: the Intenso and Divino 16 photos from the original files, and two new Intenso Maxi products (36 and 54).
    const img5 = await tx`insert into settings (key, value) values ('migrated_images_v5', 'true'::jsonb) on conflict (key) do nothing returning key`
    if (img5.length) {
      await tx`insert into products (slug, name, brand, category, image, badge, description, retail_price, stock, active)
        select 'lavazza-a-modo-mio-intenso-maxi-36-kapsuli', 'Lavazza A Modo Mio Intenso Maxi – 36 капсули', 'Lavazza', 'capsules',
          '/assets/produkti/lavazza-a-modo-mio-intenso-maxi-36-kapsuli.webp', null, 'Опаковка: 36 капсули\nСъвместимост: Lavazza A Modo Mio', 0, 0, true
        where not exists (select 1 from products where slug = 'lavazza-a-modo-mio-intenso-maxi-36-kapsuli')`
      await tx`insert into products (slug, name, brand, category, image, badge, description, retail_price, stock, active)
        select 'lavazza-a-modo-mio-intenso-maxi-54-kapsuli', 'Lavazza A Modo Mio Intenso Maxi – 54 капсули', 'Lavazza', 'capsules',
          '/assets/produkti/lavazza-a-modo-mio-intenso-maxi-54-kapsuli.webp', null, 'Опаковка: 54 капсули\nСъвместимост: Lavazza A Modo Mio', 0, 0, true
        where not exists (select 1 from products where slug = 'lavazza-a-modo-mio-intenso-maxi-54-kapsuli')`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-intenso-16-kapsuli.webp' where slug = 'lavazza-a-modo-mio-intenso-16-kapsuli'`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-divino-16-kapsuli.webp' where slug = 'lavazza-a-modo-mio-divino-16-kapsuli'`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-intenso-maxi-36-kapsuli.webp' where slug = 'lavazza-a-modo-mio-intenso-maxi-36-kapsuli'`
      await tx`update products set image = '/assets/produkti/lavazza-a-modo-mio-intenso-maxi-54-kapsuli.webp' where slug = 'lavazza-a-modo-mio-intenso-maxi-54-kapsuli'`
    }
  })
}

const g = globalThis as unknown as { __czBoot?: Promise<void> }
/** Creates tables, default settings, the session secret and a starting catalogue the first time the site runs. */
export function ensureSetup() {
  if (!g.__czBoot) g.__czBoot = run().catch(e => { g.__czBoot = undefined; throw e })
  return g.__czBoot
}
