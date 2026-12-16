import { getSettings } from '@/lib/settings'
import CheckoutForm from './CheckoutForm'
export const metadata = { title: 'Поръчка', robots: { index: false } }
export default async function Checkout() {
  const s = await getSettings()
  return <div className="wrap section"><CheckoutForm s={{ free: Number(s.free_delivery_over), office: Number(s.office_delivery_fee), address: Number(s.address_delivery_fee), cod: Number(s.cod_fee), phoneReq: !!s.phone_required_for_delivery }} /></div>
}
