import type { MetadataRoute } from 'next'
import { sql } from '@/lib/db'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.SITE_URL || ''
  const ps = await sql`select slug, updated_at from products where active`
  return [{ url: `${base}/` }, { url: `${base}/shop` }, { url: `${base}/wholesale` }, { url: `${base}/kontakti` }, { url: `${base}/dostavka-i-plashtane` }, ...ps.map(p => ({ url: `${base}/product/${p.slug}`, lastModified: p.updated_at }))]
}
