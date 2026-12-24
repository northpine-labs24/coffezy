import Link from 'next/link'
import ContactForm from '@/components/shop/ContactForm'
import { getSettings } from '@/lib/settings'
import { filled } from '@/lib/filled'

export const metadata = { title: 'Контакти' }

const QA = [
  { href: '/dostavka-i-plashtane', label: 'Доставка – цени и срокове' },
  { href: '/vrashtane', label: 'Връщане и замяна' },
  { href: '/dostavka-i-plashtane', label: 'Плащане с карта и наложен платеж' },
  { href: '/obshti-usloviya', label: 'Общи условия' }
]

export default async function Page() {
  const s = await getSettings()
  const email = filled(s.shop_email), phone = filled(s.shop_phone)
  return (
    <div className="wrap section ct">
      <div className="ct-intro">
        <div className="faint" style={{ fontSize: 13, marginBottom: 20 }}><Link href="/">Начало</Link> / Контакти</div>
        <h1 className="page-title">Как да ви <span style={{ color: 'var(--caramel)' }}>помогнем?</span></h1>
        <p>Пишете ни за поръчка, продукт или цени на едро. Отговаряме до 1 работен ден.</p>
      </div>

      <div className="ct-grid">
        <div className="ct-form-wrap">
          <ContactForm />
        </div>
        <aside className="ct-aside">
          {phone
            ? <a className="ct-chan" href={`tel:${phone}`}><small>ТЕЛЕФОН</small><strong>{phone}</strong><span>Работно време: по договаряне</span></a>
            : <div className="ct-chan"><small>ТЕЛЕФОН</small><strong>Скоро</strong><span>Ще добавим номера на екипа</span></div>}
          {email
            ? <a className="ct-chan" href={`mailto:${email}`}><small>ИМЕЙЛ</small><strong>{email}</strong><span>Отговор до 1 работен ден</span></a>
            : <div className="ct-chan"><small>ИМЕЙЛ</small><strong>Скоро</strong><span>Ще добавим имейла</span></div>}
          <Link className="ct-biz" href="/wholesale/request"><em>ЗА БИЗНЕСА</em><strong>Кафе за офис, ресторант или хотел?</strong><span>Заявете цена на едро →</span></Link>
        </aside>
      </div>

      <section className="ct-qa" aria-labelledby="ct-qa-title">
        <h2 id="ct-qa-title">Бързи отговори</h2>
        <div className="ct-qa-grid">
          {QA.map(q => <Link key={q.label} href={q.href}>{q.label} <span aria-hidden="true">›</span></Link>)}
        </div>
      </section>
    </div>
  )
}
