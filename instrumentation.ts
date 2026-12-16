// Runs once when a server instance starts: creates tables and defaults on a fresh database.
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.DATABASE_URL) {
    const { ensureSetup } = await import('./lib/bootstrap')
    await ensureSetup().catch(e => console.error('Database setup failed', e))
  }
}
