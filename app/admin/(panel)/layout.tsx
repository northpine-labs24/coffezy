import { requireUser, can, ROLE_LABEL } from '@/lib/auth'
import { sql } from '@/lib/db'
import SideNav from '@/components/admin/SideNav'
import Icon from '@/components/Icon'
import { logout } from '../login/actions'
import Link from 'next/link'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Админ', robots: { index: false, follow: false } }

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  const [{ orders, requests }] = await sql`select
    (select count(*)::int from orders where status = 'new') as orders,
    (select count(*)::int from wholesale_requests where status in ('new','personal')) as requests`
  const items = [
    { href: '/admin', label: 'Табло', icon: 'home', s: 'dashboard' },
    { href: '/admin/orders', label: 'Поръчки', icon: 'bag', s: 'orders', count: orders },
    { href: '/admin/products', label: 'Продукти', icon: 'box', s: 'products' },
    { href: '/admin/wholesale', label: 'Заявки на едро', icon: 'b2b', s: 'wholesale', count: requests, color: 'var(--caramel)' },
    { href: '/admin/customers', label: 'Клиенти', icon: 'users', s: 'customers' },
    { href: '/admin/settings', label: 'Настройки', icon: 'gear', s: 'settings' }
  ].filter(i => can(user.role, i.s as never))
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/admin" className="row brand" style={{ padding: '0 10px 22px', gap: 10 }}>
          <img src="/assets/coffezy-logo.png" alt="Coffezy" style={{ height: 24 }} />
          <span className="badge b-brown" style={{ fontSize: 11, letterSpacing: '.08em', height: 22 }}>АДМИН</span>
        </Link>
        <SideNav items={items} />
        <a className="nav" href="/" target="_blank" rel="noreferrer"><Icon name="ext" size={19} width={1.8} /><span>Към сайта</span></a>
        <div className="me" style={{ marginTop: 'auto', borderTop: '1px solid var(--line)', padding: '14px 8px 0' }}>
          <Link href="/admin/account" className="row" style={{ gap: 10 }}>
            <span style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--dark)', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 600 }}>{user.name[0]}</span>
            <span><strong style={{ display: 'block', fontSize: 14 }}>{user.name}</strong><span className="faint" style={{ fontSize: 12 }}>{ROLE_LABEL[user.role]}</span></span>
          </Link>
          <form action={logout}><button className="chip" style={{ marginTop: 12, width: '100%', justifyContent: 'center' }}><Icon name="logout" size={15} />Изход</button></form>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  )
}
