'use client'
import Link from 'next/link'
import { useState } from 'react'
import Icon from '@/components/Icon'
import { useCart } from './Cart'

export default function Header() {
  const { lines, setOpen } = useCart()
  const [menu, setMenu] = useState(false)
  const count = lines.reduce((s, l) => s + l.count, 0)
  return (
    <header className="shop-header">
      <div className="bar">
        <Link href="/" aria-label="Coffezy – начало"><img src="/assets/coffezy-logo.png" alt="Coffezy" style={{ height: 30 }} /></Link>
        <nav className={'shop-nav' + (menu ? ' open' : '')} aria-label="Основно меню" onClick={() => setMenu(false)}>
          <Link href="/shop">Магазин</Link><Link href="/shop?cat=beans">На зърна</Link><Link href="/shop?cat=capsules">Капсули</Link><Link href="/wholesale">За бизнеса</Link><Link href="/#contacts">Контакти</Link>
        </nav>
        <div className="row" style={{ gap: 8 }}>
          <Link href="/shop" className="icon-btn" aria-label="Търсене"><Icon name="search" size={19} /></Link>
          <button className="icon-btn" aria-label={`Количка, ${count} продукта`} onClick={() => setOpen(true)}><Icon name="cart" size={20} width={1.9} /><span className="cart-count">{count}</span></button>
          <button className="icon-btn menu-btn" aria-label="Меню" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="menu" size={20} color="#fff" /></button>
        </div>
      </div>
    </header>
  )
}
