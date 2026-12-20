import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { id } = await req.json().catch(() => ({}));
  if (!ObjectId.isValid(id)) return json({ error: 'Bad league' }, 400);
  const db = await getDb();
  await db.collection('leagues').updateOne({ _id: new ObjectId(id) }, { $pull: { members: s.uid } });
  await db.collection('leagues').deleteOne({ _id: new ObjectId(id), members: { $size: 0 } });
  return json({ ok: true });
}
