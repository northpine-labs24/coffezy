import Link from 'next/link'
import Icon from '@/components/Icon'
import ProductCard from '@/components/shop/ProductCard'
import Newsletter from '@/components/shop/Newsletter'
import { listProducts, brands } from '@/lib/catalog'

const LOGOS: Record<string, [string, number]> = { Lavazza: ['/assets/logo-lavazza.png', 40], 'Dolce Gusto': ['/assets/logo-dolce-gusto.png', 58], Davidoff: ['/assets/logo-davidoff.png', 26] }
const PERKS: [string, string, string][] = [['truck', 'Доставка до врата', 'До адрес или офис на куриер'], ['card', 'Лесно плащане', 'Наложен платеж или банков път'], ['b2b', 'Продажби на едро', 'Индивидуална оферта за бизнеса'], ['shield', 'Оригинални продукти', 'Само от официални вносители']]
const CATS: [string, string, string, string][] = [['beans', 'На зърна', '/assets/category-beans.jpg', '#F3EDE6'], ['ground', 'Мляно', '/assets/category-ground.jpg', '#ECE5DC'], ['capsules', 'Капсули', '/assets/category-capsules.jpg', '#F3F1EC'], ['accessories', 'Аксесоари', '/assets/category-accessories.jpg', '#F1EDE8']]

export default async function Home() {
  const [products, bs] = await Promise.all([listProducts({ limit: 8 }), brands()])
  const marquee = [...bs, ...bs, ...bs, ...bs]
  return (
    <>
      <section className="wrap" style={{ paddingTop: 16, paddingBottom: 40 }}>
        <div className="hero">
          <video src="/assets/coffee-pour.mp4" poster="/assets/coffee-pour-poster.jpg" autoPlay muted playsInline loop preload="auto" aria-hidden="true" />
          <div className="shade" aria-hidden="true" />
          <div className="copy">
            <span className="eyebrow">ВСЯКА ЧАША Е ИЗЖИВЯВАНЕ</span>
            <h1>Перфектното кафе<br /><span style={{ color: 'var(--caramel-light)' }}>започва тук.</span></h1>
            <p>Изберете кафе, което пасва на вашата машина и вашия вкус – от плътно и наситено до меко и ароматно.</p>
            <Link href="/shop" className="btn btn-green" style={{ height: 58 }}>Открий своето кафе <Icon name="arrow" /></Link>
          </div>
        </div>
      </section>
      <section className="wrap" style={{ paddingBottom: 40 }} aria-label="Нашите предимства">
        <div className="perks">{PERKS.map(([ic, t, s]) => <div key={t} className="perk"><span className="ic"><Icon name={ic} size={24} color="var(--caramel)" width={1.7} /></span><span><strong style={{ display: 'block', fontSize: 17 }}>{t}</strong><span className="muted" style={{ fontSize: 15 }}>{s}</span></span></div>)}</div>
      </section>
      <section className="wrap" style={{ paddingBottom: 48 }}>
        <div className="cats">{CATS.map(([k, l, img, bg]) => <Link key={k} href={`/shop?cat=${k}`} className="cat" style={{ background: bg }}><img src={img} alt="" /><span>{l}</span></Link>)}</div>
      </section>
      <section className="wrap section" id="shop">
        <div className="between" style={{ alignItems: 'flex-end', flexWrap: 'wrap', marginBottom: 32 }}>
          <h2 className="section-title">Най-новите<br /><span style={{ color: 'var(--caramel)' }}>продукти</span></h2>
          <Link href="/shop" className="btn btn-outline">Виж всички <Icon name="arrow" /></Link>
        </div>
        {products.length === 0 && <p className="muted">Каталогът се подготвя.</p>}
        <div className="grid-products">{products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}</div>
      </section>
      {bs.length > 0 && (
        <section aria-label="Марки, с които работим" style={{ padding: '8px 0 80px' }}>
          <p style={{ textAlign: 'center', fontSize: 14, fontWeight: 600, letterSpacing: '.14em', color: 'var(--muted2)', margin: '0 0 28px' }}>МАРКИ, С КОИТО РАБОТИМ</p>
          <div className="brands"><div className="brands-track">{marquee.map((b, i) => <div key={i}>{LOGOS[b] ? <img src={LOGOS[b][0]} alt={b} style={{ height: LOGOS[b][1], width: 'auto' }} /> : b}</div>)}</div></div>
        </section>
      )}
      <section className="wrap" style={{ paddingBottom: 80 }}>
        <div className="bento">
          <div style={{ background: 'var(--latte)', borderRadius: 40, display: 'flex', flexDirection: 'column', minHeight: 620, overflow: 'hidden' }}>
            <div style={{ padding: '44px 44px 0' }}>
              <span className="row" style={{ display: 'inline-flex', gap: 10, background: '#fff', fontSize: 14, fontWeight: 600, padding: '8px 16px 8px 8px', borderRadius: 999 }}><span className="badge" style={{ background: 'var(--pistachio)' }}>ЕДРО</span>За кафенета, ресторанти и офиси</span>
              <h2 style={{ fontSize: 'clamp(34px, 3.6vw, 52px)', lineHeight: 1.02, letterSpacing: '-.025em', margin: '22px 0 0', color: 'var(--dark)' }}>Кафе на едро<br /><span style={{ color: 'var(--caramel)' }}>за вашия бизнес</span></h2>
              <p className="muted" style={{ fontSize: 17, lineHeight: 1.55, maxWidth: 440 }}>Цени по количество, видими веднага след въвеждане на ЕИК. Изпратете заявка за минута.</p>
              <div className="row" style={{ flexWrap: 'wrap', marginTop: 20 }}><Link href="/wholesale/request" className="btn btn-green">Заявете оферта <Icon name="arrow" /></Link><Link href="/wholesale" className="btn btn-outline">Как работи</Link></div>
            </div>
            <div style={{ flex: 1, minHeight: 280, position: 'relative' }}><img src="/assets/wholesale-lavazza.jpg" alt="Кафе на едро – пакети и кашони" style={{ position: 'absolute', inset: '8px 16px 16px', width: 'calc(100% - 32px)', height: 'calc(100% - 24px)', objectFit: 'contain', objectPosition: 'right bottom', mixBlendMode: 'multiply' }} /></div>
          </div>
          <div style={{ display: 'grid', gridTemplateRows: 'auto 1fr', gap: 16 }}>
            <Link href="/shop" aria-label="Промоции на месеца" style={{ display: 'block', borderRadius: 40, overflow: 'hidden', aspectRatio: '2 / 1', background: '#EAD7C6' }}><img src="/assets/promo-lavazza.jpg" alt="Промоции на месеца" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 85%' }} /></Link>
            <Newsletter />
          </div>
        </div>
      </section>
    </>
  )
}
