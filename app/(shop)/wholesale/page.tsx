import Link from 'next/link'
import Icon from '@/components/Icon'
import Bag from '@/components/Bag'
import { productsWithTiers } from '@/lib/wholesale'
import { KIND } from '@/lib/format'

export const metadata = { title: 'Кафе на едро за бизнеса', description: 'Кафе на едро за кафенета, ресторанти, хотели и офиси. Цени по количество, фактура и доставка до обекта.' }
const WHO: [string, string, string][] = [['cash', 'Кафенета и барове', 'Еспресо на зърна за професионални машини'], ['home', 'Ресторанти и хотели', 'Стабилни доставки и любезно обслужване'], ['b2b', 'Офиси', 'Капсули и мляно кафе за екипа'], ['box', 'Магазини', 'Опаковки за препродажба']]
const FAQ: [string, string][] = [['Кога виждам цените?', 'Веднага след като въведете ЕИК на фирмата във формата за заявка.'], ['Има ли минимално количество?', 'Да – всеки продукт има свой минимум, а поръчката има общ минимум. Виждате ги в заявката.'], ['Как се плаща?', 'По банков път по проформа фактура. Фактурата се издава на фирмата.'], ['Какво става при големи количества?', 'Консултант ви предлага персонална цена.']]

export default async function Wholesale() {
  const products = await productsWithTiers()
  return (
    <>
      <section className="wrap" style={{ paddingTop: 16 }}>
        <div style={{ background: 'var(--dark)', borderRadius: 40, overflow: 'hidden', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))', alignItems: 'center' }}>
          <div style={{ padding: 'clamp(28px, 5vw, 60px)' }}>
            <span className="eyebrow">ЗА БИЗНЕСА</span>
            <h1 style={{ fontSize: 'clamp(36px, 4.4vw, 60px)', lineHeight: 1, letterSpacing: '-.03em', color: '#fff', marginTop: 18 }}>Кафе на едро<br /><span style={{ color: 'var(--caramel-light)' }}>без излишни разговори.</span></h1>
            <p style={{ color: '#E7DDD2', fontSize: 18, lineHeight: 1.6, maxWidth: 460 }}>Изберете продуктите, въведете ЕИК и вижте цените си веднага. Колкото повече – толкова по-ниска цена.</p>
            <Link href="/wholesale/request" className="btn btn-green" style={{ height: 60, marginTop: 10 }}>Направи заявка <Icon name="arrow" /></Link>
          </div>
          <img src="/assets/wholesale-lavazza.jpg" alt="Кашони кафе за бизнеса" style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 320 }} />
        </div>
      </section>
      <section className="wrap section">
        <h2 className="section-title" style={{ fontSize: 40, marginBottom: 24 }}>За кого работим</h2>
        <div className="perks">{WHO.map(([ic, t, s]) => <div key={t} className="perk"><span className="ic"><Icon name={ic} size={24} color="var(--caramel)" width={1.7} /></span><span><strong style={{ display: 'block', fontSize: 17 }}>{t}</strong><span className="muted" style={{ fontSize: 15 }}>{s}</span></span></div>)}</div>
      </section>
      <section className="wrap section">
        <div className="between" style={{ flexWrap: 'wrap', marginBottom: 24 }}><h2 className="section-title" style={{ fontSize: 40 }}>Продукти на едро</h2><span className="muted">Цените виждате след ЕИК</span></div>
        <div className="grid-products">
          {products.map((p, i) => (
            <article key={p.id} className="pcard">
              <div className="img" style={{ background: ['#F3EDE6', '#F3F1EC', '#F1EDE8'][i % 3] }}><Bag bag={p.bag_color} top={p.top_color} w={130} image={p.image} alt={p.name} /></div>
              <div className="body">
                <span className="muted" style={{ fontSize: 13, fontWeight: 600 }}>{p.brand} · {KIND[p.category]}</span>
                <h3>{p.name}</h3>
                <span className="muted" style={{ fontSize: 13, marginTop: 6 }}>от {p.wholesale_min} оп. · {p.tiers.length} нива на цената</span>
                <div className="foot"><Link href={`/wholesale/request?p=${p.id}`} className="btn btn-outline btn-sm"><Icon name="plus" size={16} />Добави в заявката</Link></div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className="wrap section" style={{ maxWidth: 860 }}>
        <h2 className="section-title" style={{ fontSize: 40, marginBottom: 20 }}>Въпроси</h2>
        {FAQ.map(([q, a]) => <details key={q} style={{ borderBottom: '1px solid var(--line)', padding: '18px 0' }}><summary style={{ fontWeight: 600, fontSize: 18, cursor: 'pointer' }}>{q}</summary><p className="muted" style={{ lineHeight: 1.6 }}>{a}</p></details>)}
        <div style={{ textAlign: 'center', marginTop: 40 }}><Link href="/wholesale/request" className="btn btn-green" style={{ height: 64, padding: '0 40px', fontSize: 18 }}>Направи заявка <Icon name="arrow" /></Link></div>
      </section>
    </>
  )
}
