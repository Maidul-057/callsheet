import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { getFixture, simplify, getModel, isUpset } from '@/lib/football';

const int = (v, lo, hi) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
};

export async function POST(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const body = await req.json().catch(() => ({}));
  const fid = Number(body.fixtureId);
  const h = int(body.h, 0, 15);
  const a = int(body.a, 0, 15);
  const conf = int(body.conf, 1, 5) || 3;
  const note = String(body.note || '').slice(0, 280);
  if (!fid || h === null || a === null) return json({ error: 'Enter a score for both teams.' }, 400);
  const raw = await getFixture(fid).catch(() => null);
  if (!raw) return json({ error: 'Match not found.' }, 404);
  const fx = simplify(raw);
  if (Date.now() / 1000 >= fx.ts || !['NS', 'TBD'].includes(fx.status)) {
    return json({ error: 'This match has started. Predictions are locked.' }, 409);
  }
  const model = await getModel(fid);
  const upset = isUpset(model, h, a);
  const db = await getDb();
  await db.collection('predictions').updateOne(
    { userId: s.uid, fixtureId: fid },
    {
      $set: {
        userId: s.uid, fixtureId: fid, ts: fx.ts, h, a, conf, note, model, upset,
        league: { id: fx.league.id, name: fx.league.name, logo: fx.league.logo },
        home: fx.home, away: fx.away, updatedAt: new Date(), settled: false
      },
      $setOnInsert: { createdAt: new Date() }
    },
    { upsert: true }
  );
  return json({ ok: true, upset });
}
