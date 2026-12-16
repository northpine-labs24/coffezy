'use client'
import { useActionState } from 'react'
import { subscribe } from '@/app/(shop)/actions'
export default function Newsletter() {
  const [s, action, pending] = useActionState(subscribe, {})
  return (
    <form action={action} style={{ background: 'var(--cream2)', borderRadius: 32, padding: 32, display: 'flex', flexDirection: 'column', gap: 12, justifyContent: 'center' }}>
      <h2 style={{ fontSize: 30, lineHeight: 1.05, letterSpacing: '-.02em', color: 'var(--dark)' }}>Нови продукти и промоции</h2>
      <p className="muted" style={{ margin: 0 }}>Директно в пощата ви. Без спам.</p>
      {s.ok ? <div className="alert alert-ok">Благодарим! Записахме ви.</div> : (
        <div className="row" style={{ background: '#fff', borderRadius: 999, padding: 6, flexWrap: 'wrap' }}>
          <label htmlFor="nl" className="visually-hidden">Имейл адрес</label>
          <input id="nl" name="email" type="email" required placeholder="Вашият имейл адрес" style={{ flex: '1 1 180px', border: 'none', outline: 'none', padding: '0 16px', height: 48, background: 'none', fontSize: 16 }} />
          <button className="btn btn-green" disabled={pending}>Абонирай се</button>
        </div>
      )}
      {s.error && <span className="err">{s.error}</span>}
    </form>
  )
}
