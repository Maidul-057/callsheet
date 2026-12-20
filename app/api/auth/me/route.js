import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function GET() {
  const s = await getSession();
  if (!s) return unauthorized();
  const db = await getDb();
  const u = await db.collection('users').findOne({ _id: new ObjectId(s.uid) }, { projection: { hash: 0 } });
  if (!u) return unauthorized();
  return json({ id: String(u._id), name: u.name, email: u.email, teams: u.teams || [], prefs: u.prefs || { remind: true, lineup: true } });
}
