'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Icon from '@/components/Icon'

type Item = { href: string; label: string; icon: string; count?: number; color?: string }
export default function SideNav({ items }: { items: Item[] }) {
  const path = usePathname()
  return (
    <>
      {items.map(it => {
        const on = it.href === '/admin' ? path === '/admin' : path.startsWith(it.href)
        return (
          <Link key={it.href} href={it.href} className={'nav' + (on ? ' on' : '')}>
            <Icon name={it.icon} size={19} width={1.8} />
            <span>{it.label}</span>
            {!!it.count && <span className="cnt" style={{ background: it.color || 'var(--green)' }}>{it.count}</span>}
          </Link>
        )
      })}
    </>
  )
}
