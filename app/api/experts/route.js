import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { getFixture, simplify } from '@/lib/football';

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const b = await req.json().catch(() => ({}));
  const fid = Number(b.fixtureId);
  const source = String(b.source || '').trim().slice(0, 40);
  const h = Number(b.h), a = Number(b.a);
  let link = String(b.link || '').trim().slice(0, 300);
  if (link && !/^https?:\/\//i.test(link)) link = '';
  if (!fid || !source || !Number.isInteger(h) || !Number.isInteger(a) || h < 0 || a < 0 || h > 15 || a > 15) {
    return json({ error: 'Add a source name and a score.' }, 400);
  }
  const db = await getDb();
  const mine = await db.collection('predictions').findOne({ userId: s.uid, fixtureId: fid });
  if (!mine) return json({ error: 'Lock your own call first.' }, 403);
  const raw = await getFixture(fid).catch(() => null);
  if (!raw) return json({ error: 'Match not found.' }, 404);
  const fx = simplify(raw);
  if (Date.now() / 1000 >= fx.ts) return json({ error: 'Expert calls can only be added before kick-off.' }, 409);
  await db.collection('experts').updateOne(
    { fixtureId: fid, sourceKey: source.toLowerCase() },
    {
      $set: { fixtureId: fid, ts: fx.ts, source, sourceKey: source.toLowerCase(), h, a, link, addedBy: s.uid, addedByName: s.name, settled: false },
      $setOnInsert: { createdAt: new Date() }
    },
    { upsert: true }
  );
  return json({ ok: true });
}

export async function DELETE(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const id = new URL(req.url).searchParams.get('id');
  if (!ObjectId.isValid(id)) return json({ error: 'Bad id' }, 400);
  const db = await getDb();
  await db.collection('experts').deleteOne({ _id: new ObjectId(id), addedBy: s.uid, settled: { $ne: true } });
  return json({ ok: true });
}
