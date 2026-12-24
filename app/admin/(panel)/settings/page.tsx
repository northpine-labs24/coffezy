import { requireUser, ROLE_LABEL, type Role } from '@/lib/auth'
import { sql } from '@/lib/db'
import { getSettings } from '@/lib/settings'
import { dateTime } from '@/lib/format'
import { Top, Badge } from '@/components/admin/ui'
import { saveSettings, addUser, toggleUser, resetUserPassword } from './actions'

const OK: Record<string, string> = { '1': 'Настройките са запазени.', user: 'Потребителят е добавен.', pw: 'Паролата е сменена. Потребителят трябва да влезе отново.' }

export default async function Settings({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const me = await requireUser('settings')
  const sp = await searchParams
  const s = await getSettings()
  const users = await sql`select id, email, name, role, active, last_login_at from users order by created_at`
  const F = (label: string, name: string, value: unknown, extra: Record<string, unknown> = {}) => <label className="label">{label}<input className="input" name={name} defaultValue={String(value ?? '')} {...extra} /></label>
  return (
    <>
      <Top title="Настройки" />
      {sp.ok && <div className="alert alert-ok" style={{ marginBottom: 14 }}>{OK[sp.ok] || 'Готово.'}</div>}
      {sp.err && <div className="alert alert-err" style={{ marginBottom: 14 }}>{sp.err}</div>}
      <form action={saveSettings} className="stack" style={{ gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16 }}>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Доставка</div>
            {F('Безплатна доставка над (€)', 'free_delivery_over', s.free_delivery_over, { type: 'number', step: '0.01', min: 0 })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {F('До офис (€)', 'office_delivery_fee', s.office_delivery_fee, { type: 'number', step: '0.01', min: 0 })}
              {F('До адрес (€)', 'address_delivery_fee', s.address_delivery_fee, { type: 'number', step: '0.01', min: 0 })}
            </div>
            <label className="check"><input type="checkbox" name="phone_required_for_delivery" defaultChecked={s.phone_required_for_delivery} />Телефонът е задължителен при доставка (куриерите изпращат SMS)</label>
            <p className="faint" style={{ fontSize: 12, margin: 0 }}>Автоматичното създаване на товарителници през API на Еконт и Спиди се добавя, когато имате договор и ключове от тях.</p>
          </div>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Плащане</div>
            {F('Такса наложен платеж (€)', 'cod_fee', s.cod_fee, { type: 'number', step: '0.01', min: 0 })}
            {F('IBAN за банков път', 'iban', s.bank_details?.iban)}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>{F('Банка', 'bank', s.bank_details?.bank)}{F('Титуляр', 'holder', s.bank_details?.holder)}</div>
            <p className="faint" style={{ fontSize: 12, margin: 0 }}>Плащането с карта, Apple Pay и Google Pay се включва, когато свържете Stripe или myPOS.</p>
          </div>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Едро</div>
            {F('Минимална поръчка (общо опаковки)', 'wholesale_min_order_qty', s.wholesale_min_order_qty, { type: 'number', min: 1 })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {F('Валидност на офертата (дни)', 'offer_valid_days', s.offer_valid_days, { type: 'number', min: 1 })}
              {F('Напомняне след (часа)', 'reminder_hours', s.reminder_hours, { type: 'number', min: 1 })}
            </div>
          </div>
          <div className="card stack" style={{ gap: 12 }}>
            <div className="card-title" style={{ margin: 0 }}>Контакти на магазина</div>
            {F('Имейл', 'shop_email', s.shop_email)}{F('Телефон', 'shop_phone', s.shop_phone)}
          </div>
        </div>
        <button className="btn btn-green" style={{ alignSelf: 'flex-start' }}>Запази настройките</button>
      </form>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-title">Екип и достъп</div>
        <p className="muted" style={{ fontSize: 13, marginTop: 0 }}>Администратор – всичко. Склад – поръчки и продукти. Търговец – поръчки, заявки на едро и клиенти.</p>
        <div className="tbl" style={{ border: 'none' }}><table>
          <thead><tr><th>Име</th><th>Имейл</th><th>Роля</th><th>Последен вход</th><th>Статус</th><th>Нова парола</th></tr></thead>
          <tbody>{users.map(u => (
            <tr key={u.id}>
              <td><strong>{u.name}</strong>{u.id === me.id && <span className="faint"> (вие)</span>}</td><td>{u.email}</td><td>{ROLE_LABEL[u.role as Role]}</td>
              <td className="faint">{u.last_login_at ? dateTime(u.last_login_at) : '—'}</td>
              <td><form action={toggleUser}><input type="hidden" name="id" value={u.id} /><button className="chip" disabled={u.id === me.id}>{u.active ? <Badge kind="green">Активен</Badge> : <Badge kind="grey">Спрян</Badge>}{u.id !== me.id && (u.active ? 'Спри' : 'Пусни')}</button></form></td>
              <td><form action={resetUserPassword} className="row" style={{ gap: 6 }}><input type="hidden" name="id" value={u.id} /><input className="input" type="password" name="password" minLength={12} required placeholder="мин. 10 символа" autoComplete="new-password" style={{ height: 38, width: 160 }} /><button className="chip">Смени</button></form></td>
            </tr>))}
          </tbody>
        </table></div>
        <form action={addUser} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 160px 1fr auto', gap: 10, alignItems: 'end', marginTop: 14 }}>
          <label className="label">Име<input className="input" name="name" required maxLength={80} /></label>
          <label className="label">Имейл<input className="input" name="email" type="email" required /></label>
          <label className="label">Роля<select className="select" name="role" defaultValue="warehouse"><option value="admin">Администратор</option><option value="warehouse">Склад</option><option value="sales">Търговец</option></select></label>
          <label className="label">Начална парола<input className="input" name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
          <button className="btn btn-dark btn-sm" style={{ height: 48 }}>Добави</button>
        </form>
      </div>
    </>
  )
}
