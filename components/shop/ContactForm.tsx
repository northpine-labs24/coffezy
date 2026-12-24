'use client'
import { useActionState, useState } from 'react'
import Link from 'next/link'
import { sendContact } from '@/app/(shop)/kontakti/actions'
import { TOPICS, type ContactState } from '@/lib/contact'

const initial: ContactState = {}

export default function ContactForm() {
  const [round, setRound] = useState(0)
  return <ContactFormRound key={round} onAgain={() => setRound(r => r + 1)} />
}

function ContactFormRound({ onAgain }: { onAgain: () => void }) {
  const [s, action, pending] = useActionState(sendContact, initial)
  const [topic, setTopic] = useState(s.fields?.topic || '')
  const f = s.fields || {}

  if (s.ok) {
    const first = (f.name || '').split(/\s+/)[0]
    return (
      <div className="ct-card ct-done on">
        <div className="ct-done-top">
          <span className="ct-check" aria-hidden="true">✓</span>
          <div>
            <h2>Съобщението е изпратено</h2>
            <p>Благодарим{first ? `, ${first}` : ''}! Ще ви отговорим на <strong>{s.email}</strong>.</p>
          </div>
        </div>
        <div className="ct-ticket">
          <div className="ct-row"><span>Номер на запитването</span><strong>{s.ticket}</strong></div>
          <div className="ct-row"><span>Тема</span><strong>{s.topic}</strong></div>
          <div className="ct-row"><span>Очакван отговор</span><strong>до 1 работен ден</strong></div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link className="btn btn-green" href="/">Към магазина →</Link>
          <button type="button" className="btn btn-outline" onClick={onAgain}>Ново запитване</button>
        </div>
      </div>
    )
  }

  return (
    <form action={action} className="ct-card" noValidate>
      <div className="ct-head"><h2>Изпратете запитване</h2><span><b className="ct-req">*</b> задължително</span></div>
      <div className="ct-fields">
        <div className="fl">
          <input id="ct-name" name="name" type="text" placeholder=" " autoComplete="name" defaultValue={f.name} required />
          <label htmlFor="ct-name">Име и фамилия <b className="ct-req">*</b></label>
        </div>
        <div className="fl">
          <input id="ct-email" name="email" type="email" placeholder=" " autoComplete="email" defaultValue={f.email} required />
          <label htmlFor="ct-email">Имейл <b className="ct-req">*</b></label>
        </div>
        <div className="fl">
          <input id="ct-phone" name="phone" type="tel" placeholder=" " autoComplete="tel" defaultValue={f.phone} />
          <label htmlFor="ct-phone">Телефон <span style={{ fontWeight: 400 }}>(по желание)</span></label>
        </div>
        <div className="fl">
          <select id="ct-topic" name="topic" required value={topic} onChange={e => setTopic(e.target.value)}>
            <option value=""></option>
            {Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <label htmlFor="ct-topic">Тема <b className="ct-req">*</b></label>
        </div>
        {topic === 'order' && (
          <div className="ct-full fl">
            <input id="ct-order" name="order" type="text" placeholder=" " defaultValue={f.order} />
            <label htmlFor="ct-order">Номер на поръчката <span style={{ fontWeight: 400 }}>(по желание)</span></label>
          </div>
        )}
        {topic === 'b2b' && (
          <>
            <div className="ct-full fl">
              <input id="ct-company" name="company" type="text" placeholder=" " autoComplete="organization" defaultValue={f.company} />
              <label htmlFor="ct-company">Фирма <span style={{ fontWeight: 400 }}>(по желание)</span></label>
            </div>
            <div className="ct-b2b ct-full on">
              <span>За цени веднага попълнете <Link href="/wholesale/request">заявката за бизнеса</Link> – отнема около минута.</span>
            </div>
          </>
        )}
        <div className="ct-full fl">
          <textarea id="ct-msg" name="message" placeholder=" " maxLength={1000} defaultValue={f.message} required />
          <label htmlFor="ct-msg">Вашето съобщение <b className="ct-req">*</b></label>
        </div>
      </div>
      <div className="ct-foot">
        <div className="ct-agree">
          <label>
            <input type="checkbox" name="agree" required />
            <span>Съгласен/на съм данните ми да бъдат използвани само за отговор на запитването. <Link href="/poveritelnost">Поверителност</Link></span>
          </label>
        </div>
        <button className="ct-submit" type="submit" disabled={pending}>{pending ? 'Изпращане…' : 'Изпрати →'}</button>
      </div>
      {s.error && <p className="ct-notice on" role="alert">{s.error}</p>}
    </form>
  )
}
