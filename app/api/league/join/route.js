import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { code } = await req.json().catch(() => ({}));
  const c = String(code || '').trim().toUpperCase();
  const db = await getDb();
  const l = await db.collection('leagues').findOne({ code: c });
  if (!l) return json({ error: 'No league with this code.' }, 404);
  if (l.members.length >= 50) return json({ error: 'This league is full.' }, 400);
  await db.collection('leagues').updateOne({ _id: l._id }, { $addToSet: { members: s.uid } });
  return json({ ok: true, name: l.name });
}
