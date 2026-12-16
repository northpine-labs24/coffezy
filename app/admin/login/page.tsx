import LoginForm from './LoginForm'
import Icon from '@/components/Icon'

export const metadata = { title: 'Вход в админ панела', robots: { index: false, follow: false } }

export default function LoginPage() {
  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: 'var(--bg-admin)', padding: 20 }}>
      <div className="card" style={{ width: 'min(420px, 100%)', padding: 32 }}>
        <div className="row" style={{ marginBottom: 24 }}>
          <img src="/assets/coffezy-logo.png" alt="Coffezy" style={{ height: 28 }} />
          <span className="badge b-brown" style={{ letterSpacing: '.08em' }}>АДМИН</span>
        </div>
        <h1 style={{ fontSize: 26, color: 'var(--dark)' }}>Вход</h1>
        <p className="muted" style={{ margin: '6px 0 22px', fontSize: 14 }}>Само за екипа на Coffezy.</p>
        <LoginForm />
        <p className="row faint" style={{ fontSize: 12, marginTop: 18, gap: 6 }}><Icon name="shield" size={14} /> След 5 грешни опита входът се заключва за 15 минути.</p>
      </div>
    </main>
  )
}
