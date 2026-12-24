import Link from 'next/link'
import Info, { filled } from '@/components/shop/Info'
import { getSettings } from '@/lib/settings'

export const metadata = { title: 'Общи условия', robots: { index: false, follow: true } }
export default async function Page() {
  const s = await getSettings()
  return (
    <Info crumb="Общи условия" title="Общи" accent="условия" draft lead="Условията, по които се извършват поръчките в coffezy.com.">
      <h2>1. Доставчик</h2>
      <p>[фирма ЕООД / ЕТ], ЕИК [ЕИК], адрес: [адрес], телефон: {filled(s.shop_phone) || '[телефон]'}, имейл: {filled(s.shop_email) || '[имейл]'}.</p>
      <h2>2. Поръчка</h2>
      <p>Поръчката се счита за приета, когато получите потвърждение от нас. Цената и наличността се проверяват към момента на поръчката.</p>
      <h2>3. Цени и плащане</h2>
      <p>Цените са в евро и включват ДДС. Начините на плащане са описани в страницата <Link href="/dostavka-i-plashtane">Доставка и плащане</Link>.</p>
      <h2>4. Доставка</h2>
      <p>Доставката се извършва до посочения адрес или офис на куриер. Цената е описана в <Link href="/dostavka-i-plashtane">Доставка и плащане</Link>.</p>
      <h2>5. Връщане</h2>
      <p>Правата при връщане са описани в <Link href="/vrashtane">Връщане</Link>.</p>
      <h2>6. Лични данни</h2>
      <p>Личните данни се обработват съгласно <Link href="/poveritelnost">Политиката за поверителност</Link>.</p>
      <h2>7. Спорове</h2>
      <p>[Юрист: алтернативно разрешаване на спорове и компетентен съд.]</p>
    </Info>
  )
}
