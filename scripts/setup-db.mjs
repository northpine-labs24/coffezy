// Creates the tables, default settings, the first admin account and the starting catalogue.
// Usage:  DATABASE_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run db:setup
// Optional: SEED_DEMO=1 adds example customers, orders and wholesale requests.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import postgres from 'postgres'
import bcrypt from 'bcryptjs'

const url = process.env.DATABASE_URL
if (!url) { console.error('DATABASE_URL is missing'); process.exit(1) }
const sql = postgres(url, { onnotice: () => {} })
const root = path.dirname(new URL(import.meta.url).pathname)

await sql.unsafe(fs.readFileSync(path.join(root, '..', 'db', 'schema.sql'), 'utf8'))
console.log('✓ tables')

const DEFAULTS = {
  free_delivery_over: 60,
  office_delivery_fee: 4.9,
  address_delivery_fee: 6.9,
  cod_fee: 2.5,
  wholesale_min_order_qty: 20,
  offer_valid_days: 7,
  reminder_hours: 24,
  phone_required_for_delivery: true,
  bank_details: { iban: '[IBAN]', bank: '[Банка]', holder: 'Coffezy [ООД]' },
  shop_email: '[имейл на магазина]',
  shop_phone: '[телефон]'
}
for (const [key, value] of Object.entries(DEFAULTS)) {
  await sql`insert into settings (key, value) values (${key}, ${sql.json(value)}) on conflict (key) do nothing`
}
console.log('✓ settings')

const [{ count: users }] = await sql`select count(*)::int as count from users`
if (users === 0) {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || ''
  if (!email || password.length < 10) {
    console.error('No admin yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) and run again.')
    process.exit(1)
  }
  const hash = await bcrypt.hash(password, 12)
  await sql`insert into users (email, name, password_hash, role) values (${email}, ${process.env.ADMIN_NAME || 'Администратор'}, ${hash}, 'admin')`
  console.log('✓ first admin:', email)
}

const [{ count: products }] = await sql`select count(*)::int as count from products`
if (products === 0) {
  const P = [
    ['espresso-blend-1kg', 'Еспресо бленд, 1 кг', 'Lavazza', 'beans', 24.9, '#6E3A2B', '#3E1E16', 'Ново', 48, true, [[6, 18.9], [24, 17.4], [60, 15.9]]],
    ['arabica-100-250g', 'Арабика 100%, 250 г', 'illy', 'ground', 8.9, '#B9B4A3', '#6F6B57', 'Бестселър', 120, false, []],
    ['capsules-lungo-10', 'Капсули Лунго, 10 бр.', 'Lavazza', 'capsules', 4.9, '#5A4A47', '#2B1D1B', 'Промо', 4, true, [[10, 3.6], [40, 3.3], [100, 3.0]]],
    ['crema-blend-1kg', 'Крема бленд, 1 кг', 'Segafredo', 'beans', 22.9, '#C9A99D', '#8E4E3C', 'Ново', 6, true, [[6, 17.5], [24, 16.2], [60, 14.9]]],
    ['decaf-250g', 'Декафеинизирано, 250 г', 'Jacobs', 'ground', 7.9, '#8C7B6B', '#4A3F36', 'Без кофеин', 35, false, []],
    ['capsules-ristretto-10', 'Капсули Ристрето, 10 бр.', 'Lavazza', 'capsules', 4.9, '#A0522D', '#5A2C20', 'Ново', 60, true, [[10, 3.6], [40, 3.3], [100, 3.0]]],
    ['filter-arabica-500g', 'Арабика за филтър, 500 г', 'Davidoff', 'ground', 12.9, '#D8C7A8', '#8A7656', 'Бестселър', 25, false, []],
    ['espresso-intenso-1kg', 'Еспресо Интензо, 1 кг', 'Lavazza', 'beans', 26.9, '#2E2724', '#120E0C', 'Промо', 35, true, [[6, 20.4], [24, 18.9], [60, 17.3]]],
    ['espresso-cups-2', 'Чаши за еспресо, 2 бр.', 'Coffezy', 'accessories', 14.9, '#E5DDD3', '#A0522D', null, 30, false, []]
  ]
  for (const [slug, name, brand, category, price, bag, top, badge, stock, ws, tiers] of P) {
    const [{ id }] = await sql`insert into products (slug, name, brand, category, retail_price, bag_color, top_color, badge, stock, wholesale_enabled, wholesale_min, bundle2_discount, bundle3_discount, description)
      values (${slug}, ${name}, ${brand}, ${category}, ${price}, ${bag}, ${top}, ${badge}, ${stock}, ${ws}, ${category === 'capsules' ? 10 : 6}, 5, 10, ${'Опишете вкуса, произхода и за каква машина е подходящо.'}) returning id`
    for (const [min, p] of tiers) await sql`insert into product_tiers (product_id, min_qty, price) values (${id}, ${min}, ${p})`
  }
  console.log('✓ starting catalogue (edit prices in the admin panel)')
}

if (process.env.SEED_DEMO === '1') {
  const [{ count: orders }] = await sql`select count(*)::int as count from orders`
  if (orders === 0) {
    const tok = () => crypto.randomBytes(16).toString('hex')
    const prod = Object.fromEntries((await sql`select id, slug, name, brand, retail_price from products`).map(p => [p.slug, p]))
    const cust = async (type, name, email, phone, extra = {}) => (await sql`insert into customers ${sql({ type, name, email, phone, ...extra })} returning id`)[0].id
    const maria = await cust('retail', 'Мария Иванова', 'maria@example.com', '+359880000000', { newsletter: true })
    const georgi = await cust('retail', 'Георги Петров', 'georgi@example.com', '+359881111111', { has_account: true })
    const ivan = await cust('retail', 'Иван Стоянов', 'ivan@example.com', '+359882222222')
    const cafe = await cust('business', 'Мария Иванова', 'office@cafe-primer.example', '+359883333333', { company: 'Кафе Пример ООД', eik: '831641791', eik_verified: true, price_group: 'Кафенета' })
    const order = async (c, daysAgo, items, o) => {
      const sub = items.reduce((s, [slug, q]) => s + Number(prod[slug].retail_price) * q, 0)
      const fee = o.delivery_method === 'address' ? 6.9 : (sub >= 60 ? 0 : 4.9)
      const cod = o.payment_method === 'cod' ? 2.5 : 0
      const [row] = await sql`insert into orders ${sql({ token: tok(), customer_id: c, subtotal: sub.toFixed(2), delivery_fee: fee, cod_fee: cod, total: (sub + fee + cod).toFixed(2), ...o })} returning id, created_at`
      await sql`update orders set created_at = now() - ${daysAgo + ' days'}::interval, updated_at = now() where id = ${row.id}`
      for (const [slug, q] of items) {
        const p = prod[slug]
        await sql`insert into order_items (order_id, product_id, name, brand, qty, unit_price, line_total) values (${row.id}, ${p.id}, ${p.name}, ${p.brand}, ${q}, ${p.retail_price}, ${(Number(p.retail_price) * q).toFixed(2)})`
      }
      await sql`insert into order_events (order_id, kind, text, created_at) values (${row.id}, 'created', 'Поръчката е направена', now() - ${daysAgo + ' days'}::interval)`
      if (o.customer_note) await sql`insert into order_events (order_id, kind, text, created_at) values (${row.id}, 'message', ${o.customer_note}, now() - ${daysAgo + ' days'}::interval)`
      if (o.payment_status === 'paid') await sql`insert into order_events (order_id, kind, text, created_at) values (${row.id}, 'payment', 'Плащането е получено', now() - ${daysAgo + ' days'}::interval)`
    }
    const base = (name, phone, email) => ({ recipient_name: name, recipient_phone: phone, email })
    await order(georgi, 60, [['espresso-blend-1kg', 2]], { payment_method: 'card', payment_status: 'paid', delivery_method: 'econt_office', delivery_city: 'София', delivery_line: 'офис Еконт [адрес]', status: 'delivered', ...base('Георги Петров', '+359881111111', 'georgi@example.com') })
    await order(georgi, 25, [['espresso-blend-1kg', 2], ['espresso-cups-2', 1]], { payment_method: 'card', payment_status: 'paid', delivery_method: 'econt_office', delivery_city: 'София', delivery_line: 'офис Еконт [адрес]', status: 'delivered', customer_note: 'Може ли винаги в офиса на Еконт до работата?', ...base('Георги Петров', '+359881111111', 'georgi@example.com') })
    await order(maria, 70, [['arabica-100-250g', 3]], { payment_method: 'cod', delivery_method: 'speedy_office', delivery_city: 'Пловдив', delivery_line: 'офис Спиди [адрес]', status: 'delivered', payment_status: 'paid', ...base('Мария Иванова', '+359880000000', 'maria@example.com') })
    await order(georgi, 1, [['espresso-blend-1kg', 3], ['capsules-lungo-10', 2]], { payment_method: 'apple_pay', payment_status: 'paid', delivery_method: 'econt_office', delivery_city: 'София', delivery_line: 'офис Еконт [адрес]', status: 'shipped', tracking_number: '[номер]', ...base('Георги Петров', '+359881111111', 'georgi@example.com') })
    await order(ivan, 0, [['crema-blend-1kg', 1]], { payment_method: 'cod', delivery_method: 'speedy_office', delivery_city: 'Варна', delivery_line: 'офис Спиди [адрес]', customer_note: 'Моля, звъннете преди доставка – работя до 18 ч.', ...base('Иван Стоянов', '+359882222222', 'ivan@example.com') })
    await order(maria, 0, [['espresso-blend-1kg', 2], ['capsules-lungo-10', 1]], { payment_method: 'card', payment_status: 'paid', delivery_method: 'address', delivery_city: 'Пловдив', delivery_line: 'ул. [адрес] [№]', invoice_requested: true, invoice_company: '[Фирма]', invoice_eik: '831641791', invoice_mol: 'Мария Иванова', invoice_address: 'Пловдив, ул. [адрес]', ...base('Мария Иванова', '+359880000000', 'maria@example.com') })
    for (let d = 2; d < 30; d += 1) {
      if (d % 3 === 0) await order(d % 2 ? maria : georgi, d, [['capsules-ristretto-10', 1 + (d % 4)], ['arabica-100-250g', 1]], { payment_method: 'card', payment_status: 'paid', delivery_method: 'econt_office', delivery_city: 'София', delivery_line: 'офис Еконт [адрес]', status: 'delivered', ...base('Демо клиент', '+359880000000', 'demo@example.com') })
    }
    const [req] = await sql`insert into wholesale_requests ${sql({ token: tok(), customer_id: cafe, company: 'Кафе Пример ООД', eik: '831641791', eik_valid: true, contact_name: 'Мария Иванова', phone: '+359883333333', email: 'office@cafe-primer.example', valid_until: new Date(Date.now() + 7 * 864e5) })} returning id`
    for (const [slug, q] of [['espresso-blend-1kg', 24], ['crema-blend-1kg', 6], ['capsules-lungo-10', 12]]) await sql`insert into wholesale_items (request_id, product_id, qty) values (${req.id}, ${prod[slug].id}, ${q})`
    await sql`insert into request_events (request_id, kind, text) values (${req.id}, 'created', 'Заявката е изпратена от сайта')`
    console.log('✓ demo data')
  }
}

await sql.end()
console.log('Done.')
