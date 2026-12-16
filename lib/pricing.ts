// Pure price logic, shared by the browser and the server. The server always recalculates.
export type Tier = { min_qty: number; price: number }
export type Settings = {
  free_delivery_over: number; office_delivery_fee: number; address_delivery_fee: number; cod_fee: number
  wholesale_min_order_qty: number; offer_valid_days: number; reminder_hours: number; phone_required_for_delivery: boolean
  bank_details: { iban: string; bank: string; holder: string }; shop_email: string; shop_phone: string
}

export const BUNDLES = [1, 2, 3] as const
export function bundleDiscount(p: { bundle2_discount: number; bundle3_discount: number }, size: number) {
  return size === 2 ? Number(p.bundle2_discount) : size === 3 ? Number(p.bundle3_discount) : 0
}
/** Price for one cart line: `size` packs sold as a bundle, `count` bundles. */
export function bundlePrice(retail: number, discountPct: number, size: number) {
  return round(retail * size * (1 - discountPct / 100))
}
export const round = (n: number) => Math.round(n * 100) / 100

export function deliveryFee(s: Settings, method: string, subtotal: number) {
  if (subtotal >= s.free_delivery_over) return 0
  return method === 'address' ? s.address_delivery_fee : s.office_delivery_fee
}

/** Wholesale: price per pack for the quantity (prices without VAT). */
export function tierFor(tiers: Tier[], qty: number) {
  const sorted = [...tiers].sort((a, b) => a.min_qty - b.min_qty)
  let cur: (Tier & { level: number }) | null = null
  sorted.forEach((t, i) => { if (qty >= t.min_qty) cur = { ...t, level: i + 1 } })
  const next = sorted.find(t => t.min_qty > qty) || null
  return { current: cur as (Tier & { level: number }) | null, next, base: sorted[0] || null }
}

export type WItem = { product_id: number; qty: number; tiers: Tier[]; wholesale_min: number; personal_offer_over: number }
export function wholesaleTotals<T extends WItem>(items: T[], extraDiscountPct = 0) {
  let subtotal = 0, baseTotal = 0
  const lines = items.map(it => {
    const t = tierFor(it.tiers, it.qty)
    const unit = t.current ? t.current.price : t.base ? t.base.price : 0
    const line = round(unit * it.qty)
    subtotal += line
    baseTotal += (t.base ? t.base.price : unit) * it.qty
    return { ...it, unit, line, level: t.current?.level ?? 1, next: t.next, toNext: t.next ? t.next.min_qty - it.qty : 0 }
  })
  const extra = round(subtotal * extraDiscountPct / 100)
  const net = round(subtotal - extra)
  const vat = round(net * 0.2)
  return { lines, subtotal: round(subtotal), tierSaving: round(baseTotal - subtotal), extra, net, vat, total: round(net + vat) }
}
