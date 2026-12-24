import Link from 'next/link'
import Info, { filled } from '@/components/shop/Info'
import { getSettings } from '@/lib/settings'

export const metadata = { title: 'Контакти' }
export default async function Page() {
  const s = await getSettings()
  const email = filled(s.shop_email), phone = filled(s.shop_phone)
  return (
    <Info crumb="Контакти" title="Как да ви" accent="помогнем?">
      {phone && <><h2>Телефон</h2><p><a href={`tel:${phone}`}>{phone}</a></p></>}
      {email && <><h2>Имейл</h2><p><a href={`mailto:${email}`}>{email}</a></p></>}
      {!phone && !email && <p className="lead">Данните за контакт ще бъдат добавени скоро.</p>}
      <h2>За бизнеса</h2>
      <p>Кафе за офис, ресторант или хотел? <Link href="/wholesale/request">Заявете цена на едро</Link>.</p>
      <h2>Бързи отговори</h2>
      <ul>
        <li><Link href="/dostavka-i-plashtane">Доставка и плащане</Link></li>
        <li><Link href="/vrashtane">Връщане</Link></li>
        <li><Link href="/obshti-usloviya">Общи условия</Link></li>
        <li><Link href="/poveritelnost">Поверителност</Link></li>
      </ul>
    </Info>
  )
}
