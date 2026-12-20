import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const b = await req.json().catch(() => ({}));
  const fid = Number(b.fixtureId);
  if (!fid) return json({ error: 'Bad match' }, 400);
  const set = {};
  if (typeof b.remind === 'boolean') set.remind = b.remind;
  if (typeof b.lineup === 'boolean') set.lineup = b.lineup;
  const db = await getDb();
  await db.collection('alerts').updateOne({ userId: s.uid, fixtureId: fid }, { $set: { userId: s.uid, fixtureId: fid, ...set } }, { upsert: true });
  return json({ ok: true });
}
