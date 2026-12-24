import Link from 'next/link'
import { filled } from './Info'
export default function Footer({ email, phone }: { email: string; phone: string }) {
  return (
    <footer className="footer" id="contacts">
      <div className="inner">
        <div style={{ padding: '56px 56px 32px', display: 'flex', flexWrap: 'wrap', gap: 48, justifyContent: 'space-between' }}>
          <div style={{ flex: '1 1 260px', maxWidth: 320 }}><img src="/assets/coffezy-logo-light.png" alt="Coffezy" style={{ height: 40 }} /><p style={{ fontSize: 16, lineHeight: 1.55, marginTop: 18 }}>Онлайн магазин за кафе от водещи марки – за дома и за бизнеса.</p></div>
          <div className="stack" style={{ gap: 12 }}><strong style={{ color: '#fff' }}>Магазин</strong><Link href="/shop?cat=beans">Кафе на зърна</Link><Link href="/shop?cat=ground">Мляно кафе</Link><Link href="/shop?cat=capsules">Капсули</Link><Link href="/shop?cat=tea">Чай</Link><Link href="/shop?cat=machines">Кафемашини</Link></div>
          <div className="stack" style={{ gap: 12 }}><strong style={{ color: '#fff' }}>За бизнеса</strong><Link href="/wholesale">Кафе на едро</Link><Link href="/wholesale/request">Заявка за оферта</Link></div>
          <div className="stack" style={{ gap: 12 }}><strong style={{ color: '#fff' }}>Контакти</strong>{filled(phone) && <a href={`tel:${phone}`}>{phone}</a>}{filled(email) && <a href={`mailto:${email}`}>{email}</a>}<Link href="/kontakti">Как да ви помогнем</Link></div>
          <div className="stack" style={{ gap: 12 }}><strong style={{ color: '#fff' }}>Информация</strong><Link href="/dostavka-i-plashtane">Доставка и плащане</Link><Link href="/vrashtane">Връщане</Link><Link href="/obshti-usloviya">Общи условия</Link><Link href="/poveritelnost">Поверителност</Link></div>
        </div>
        <div className="big" aria-hidden="true">coffezy.</div>
        <div className="between" style={{ borderTop: '1px solid #543831', padding: '20px 56px', fontSize: 14, flexWrap: 'wrap' }}><span>© {new Date().getFullYear()} Coffezy. Всички права запазени.</span><span>Instagram · Facebook</span></div>
      </div>
    </footer>
  )
}
