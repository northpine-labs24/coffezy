import Info, { filled } from '@/components/shop/Info'
import { getSettings } from '@/lib/settings'
import { money } from '@/lib/format'

export const metadata = { title: 'Доставка и плащане' }
export default async function Page() {
  const s = await getSettings()
  const email = filled(s.shop_email), phone = filled(s.shop_phone)
  return (
    <Info crumb="Доставка и плащане" title="Доставка и" accent="плащане" lead="Доставяме кафе и капсули до адрес или до офис на куриер в цяла България.">
      <h2>Доставка</h2>
      <table><thead><tr><th>Начин</th><th>Цена</th></tr></thead><tbody>
        <tr><td>До адрес (куриер)</td><td>{money(s.address_delivery_fee)}, безплатна над {money(s.free_delivery_over)}</td></tr>
        <tr><td>До офис на куриер</td><td>{money(s.office_delivery_fee)}, безплатна над {money(s.free_delivery_over)}</td></tr>
      </tbody></table>
      <p>Пратката се изпраща след потвърждение на поръчката.</p>
      <h2>Плащане</h2>
      <ul>
        <li><strong>Наложен платеж</strong> – плащате при получаване на пратката. Таксата е {money(s.cod_fee)}.</li>
        <li><strong>Банков превод</strong> – данните за превода ще получите след поръчката.</li>
      </ul>
      <p>Цените в сайта са с включено ДДС.{email && <> За въпроси пишете на <a href={`mailto:${email}`}>{email}</a>.</>}{phone && <> Телефон: <a href={`tel:${phone}`}>{phone}</a>.</>}</p>
    </Info>
  )
}
