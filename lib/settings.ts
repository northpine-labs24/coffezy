import { sql } from './db'
import type { Settings } from './pricing'

export async function getSettings(): Promise<Settings> {
  const rows = await sql<{ key: string; value: unknown }[]>`select key, value from settings`
  return Object.fromEntries(rows.map(r => [r.key, r.value])) as Settings
}
