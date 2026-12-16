'use client'
import { startTransition, useActionState } from 'react'
import { createFirstAdmin } from './actions'

export default function SetupForm() {
  const [state, action, pending] = useActionState(createFirstAdmin, {})
  return (
    <form onSubmit={e => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)) }} className="stack" style={{ gap: 14 }}>
      <label className="label">Вашето име<input className="input" name="name" required maxLength={80} autoComplete="name" /></label>
      <label className="label">Имейл (същият като ADMIN_EMAIL във Vercel)<input className="input" name="email" type="email" required autoComplete="username" /></label>
      <label className="label">Парола (поне 12 символа)<input className="input" name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
      <label className="label">Повторете паролата<input className="input" name="repeat" type="password" minLength={12} required autoComplete="new-password" /></label>
      {state?.error && <div className="alert alert-err" role="alert">{state.error}</div>}
      <button className="btn btn-green btn-block" disabled={pending}>{pending ? 'Създаване…' : 'Създай администратор'}</button>
    </form>
  )
}
