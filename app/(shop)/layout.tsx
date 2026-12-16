import { CartProvider } from '@/components/shop/Cart'
import Header from '@/components/shop/Header'
import Footer from '@/components/shop/Footer'
import { getSettings } from '@/lib/settings'

export const dynamic = 'force-dynamic'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
  return (
    <CartProvider freeOver={Number(s.free_delivery_over)}>
      <Header />
      <main style={{ minHeight: '60vh' }}>{children}</main>
      <Footer email={s.shop_email} phone={s.shop_phone} />
    </CartProvider>
  )
}
