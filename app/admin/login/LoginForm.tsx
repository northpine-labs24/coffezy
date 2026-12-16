'use client'
import { startTransition, useActionState } from 'react'
import { login } from './actions'

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, {})
  return (
    <form onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)) }} className="stack" style={{ gap: 14 }}>
      <label className="label">Имейл<input className="input" name="email" type="email" autoComplete="username" required /></label>
      <label className="label">Парола<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
      {state?.error && <div className="alert alert-err" role="alert">{state.error}</div>}
      <button className="btn btn-green btn-block" disabled={pending}>{pending ? 'Влизане…' : 'Вход'}</button>
    </form>
  )
}
