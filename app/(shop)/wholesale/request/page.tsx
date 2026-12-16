import { productsWithTiers } from '@/lib/wholesale'
import { getSettings } from '@/lib/settings'
import RequestFlow from './RequestFlow'
export const metadata = { title: 'Заявка за оферта на едро' }
export default async function RequestPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const sp = await searchParams
  const s = await getSettings()
  // Only names, minimums and tier thresholds go to the browser here – no prices before the ЕИК step.
  const products = (await productsWithTiers()).map(p => ({ id: p.id, name: p.name, brand: p.brand, category: p.category, bag_color: p.bag_color, top_color: p.top_color, image: p.image, wholesale_min: p.wholesale_min, wholesale_step: p.wholesale_step, levels: p.tiers.map(t => t.min_qty) }))
  return <div className="wrap section" style={{ maxWidth: 760 }}><RequestFlow products={products} start={Number(sp.p) || null} minOrder={s.wholesale_min_order_qty} /></div>
}
