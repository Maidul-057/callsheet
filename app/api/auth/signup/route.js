import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';
import { createSession, json } from '@/lib/auth';

export async function POST(req) {
  const { name, email, password } = await req.json().catch(() => ({}));
  const n = String(name || '').trim().slice(0, 40);
  const e = String(email || '').trim().toLowerCase();
  const p = String(password || '');
  if (!n || !/^\S+@\S+\.\S+$/.test(e)) return json({ error: 'Enter your name and a valid email.' }, 400);
  if (p.length < 8) return json({ error: 'Password needs at least 8 characters.' }, 400);
  const db = await getDb();
  const exists = await db.collection('users').findOne({ email: e });
  if (exists) return json({ error: 'An account with this email already exists.' }, 409);
  const hash = await bcrypt.hash(p, 10);
  const doc = { name: n, email: e, hash, teams: [], createdAt: new Date() };
  const r = await db.collection('users').insertOne(doc);
  await createSession({ _id: r.insertedId, name: n });
  return json({ ok: true });
}
