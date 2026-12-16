'use client'
import { startTransition, useActionState } from 'react'
import { changePassword } from './actions'
export default function Form() {
  const [s, action, pending] = useActionState(changePassword, {})
  return (
    <form onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)) }} className="card stack" style={{ gap: 12, maxWidth: 440 }}>
      <label className="label">Текуща парола<input className="input" type="password" name="current" required autoComplete="current-password" /></label>
      <label className="label">Нова парола<input className="input" type="password" name="next" required minLength={10} autoComplete="new-password" /></label>
      <label className="label">Повторете новата парола<input className="input" type="password" name="repeat" required minLength={10} autoComplete="new-password" /></label>
      {s.error && <div className="alert alert-err">{s.error}</div>}{s.ok && <div className="alert alert-ok">{s.ok}</div>}
      <button className="btn btn-green" disabled={pending}>Смени паролата</button>
    </form>
  )
}
