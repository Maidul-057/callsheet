import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { id, name, logo } = await req.json().catch(() => ({}));
  const tid = Number(id);
  if (!tid || !name) return json({ error: 'Missing team' }, 400);
  const db = await getDb();
  const u = await db.collection('users').findOne({ _id: new ObjectId(s.uid) });
  const teams = (u.teams || []).filter((t) => t.id !== tid);
  if (teams.length >= 30) return json({ error: 'You can follow up to 30 teams.' }, 400);
  teams.push({ id: tid, name: String(name).slice(0, 60), logo: String(logo || '') });
  await db.collection('users').updateOne({ _id: u._id }, { $set: { teams } });
  return json({ teams });
}

export async function DELETE(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const tid = Number(new URL(req.url).searchParams.get('id'));
  const db = await getDb();
  await db.collection('users').updateOne({ _id: new ObjectId(s.uid) }, { $pull: { teams: { id: tid } } });
  const u = await db.collection('users').findOne({ _id: new ObjectId(s.uid) });
  return json({ teams: u.teams || [] });
}
