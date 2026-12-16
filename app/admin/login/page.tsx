import LoginForm from './LoginForm'
import SetupForm from './SetupForm'
import Icon from '@/components/Icon'
import { sql } from '@/lib/db'
import { ensureSetup } from '@/lib/bootstrap'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Вход в админ панела', robots: { index: false, follow: false } }

export default async function LoginPage() {
  await ensureSetup()
  const [{ n }] = await sql`select count(*)::int as n from users`
  const first = n === 0
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-admin)', padding: 20 }}>
      <div className="card" style={{ width: 'min(440px, 100%)', padding: 32 }}>
        <div className="row" style={{ marginBottom: 24 }}>
          <img src="/assets/coffezy-logo.png" alt="Coffezy" style={{ height: 28 }} />
          <span className="badge b-brown" style={{ letterSpacing: '.08em' }}>АДМИН</span>
        </div>
        <h1 style={{ fontSize: 26, color: 'var(--dark)' }}>{first ? 'Първоначална настройка' : 'Вход'}</h1>
        <p className="muted" style={{ margin: '6px 0 22px', fontSize: 14 }}>{first ? 'Създайте първия администраторски акаунт. Това става само веднъж.' : 'Само за екипа на Coffezy.'}</p>
        {first ? <SetupForm /> : <LoginForm />}
        {!first && <p className="row faint" style={{ fontSize: 12, marginTop: 18, gap: 6 }}><Icon name="shield" size={14} /> След 5 грешни опита входът се заключва за 15 минути.</p>}
      </div>
    </main>
  )
}
