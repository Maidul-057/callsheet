import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { leagueBoard } from '@/lib/stats';

const makeCode = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

export async function GET() {
  const s = await getSession();
  if (!s) return unauthorized();
  const db = await getDb();
  const leagues = await db.collection('leagues').find({ members: s.uid }).sort({ createdAt: 1 }).toArray();
  const out = [];
  for (const l of leagues) {
    out.push({ id: String(l._id), name: l.name, code: l.code, owner: l.ownerId === s.uid, rows: await leagueBoard(l) });
  }
  return json({ leagues: out, me: s.uid });
}

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { name } = await req.json().catch(() => ({}));
  const n = String(name || '').trim().slice(0, 40);
  if (!n) return json({ error: 'Give your league a name.' }, 400);
  const db = await getDb();
  for (let i = 0; i < 5; i++) {
    try {
      const code = makeCode();
      await db.collection('leagues').insertOne({ name: n, code, ownerId: s.uid, members: [s.uid], createdAt: new Date() });
      return json({ ok: true, code });
    } catch (e) {
      if (e.code !== 11000) throw e;
    }
  }
  return json({ error: 'Try again.' }, 500);
}
