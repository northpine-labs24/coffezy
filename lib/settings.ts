import { sql } from './db'
import { ensureSetup } from './bootstrap'
import type { Settings } from './pricing'

export async function getSettings(): Promise<Settings> {
  await ensureSetup()
  const rows = await sql<{ key: string; value: unknown }[]>`select key, value from settings where key <> 'auth_secret'`
  return Object.fromEntries(rows.map(r => [r.key, r.value])) as Settings
}
