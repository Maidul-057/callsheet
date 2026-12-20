import { getDb } from '@/lib/db';
import { json } from '@/lib/auth';

// Quick check that the site can reach its database. Shows no private data.
export async function GET() {
  const out = { db: 'error', footballKey: !!process.env.API_FOOTBALL_KEY, push: !!process.env.VAPID_PRIVATE_KEY };
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    out.db = 'ok';
  } catch (e) {
    out.dbError = String(e.message || e).replace(/mongodb(\+srv)?:\/\/[^\s]+/g, '[hidden]').slice(0, 200);
  }
  return json(out);
}
