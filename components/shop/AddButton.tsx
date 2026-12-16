'use client'
import Icon from '@/components/Icon'
import { useCart, type CartLine } from './Cart'
export default function AddButton({ p, label = 'Купи', className = 'btn btn-green btn-sm' }: { p: Omit<CartLine, 'key' | 'count'>; label?: string; className?: string }) {
  const { add } = useCart()
  return <button type="button" className={className} onClick={() => add(p)}><Icon name="cart" size={17} />{label}</button>
}
