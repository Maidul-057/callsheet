import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { fixturesByDate, withLiveOverlay, dhakaDate } from '@/lib/football';
import { settleDue } from '@/lib/settle';

export async function GET(req) {
  const s = await getSession();
  if (!s) return unauthorized();
  const date = new URL(req.url).searchParams.get('date') || dhakaDate(0);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ error: 'Bad date' }, 400);
  const db = await getDb();
  const u = await db.collection('users').findOne({ _id: new ObjectId(s.uid) });
  const teamIds = new Set((u.teams || []).map((t) => t.id));
  settleDue().catch(() => {});
  if (!teamIds.size) return json({ date, fixtures: [], noTeams: true });
  try {
    let list = (await fixturesByDate(date)).filter((f) => teamIds.has(f.home.id) || teamIds.has(f.away.id));
    list = await withLiveOverlay(list);
    list.sort((a, b) => a.ts - b.ts);
    const preds = await db.collection('predictions')
      .find({ userId: s.uid, fixtureId: { $in: list.map((f) => f.id) } }).toArray();
    const byId = new Map(preds.map((p) => [p.fixtureId, p]));
    const fixtures = list.map((f) => {
      const p = byId.get(f.id);
      return { ...f, my: p ? { h: p.h, a: p.a, conf: p.conf, pts: p.pts ?? null, settled: !!p.settled, upset: !!p.upset } : null };
    });
    return json({ date, fixtures });
  } catch (e) {
    return json({ date, fixtures: [], error: e.code === 'NO_API_KEY' ? 'NO_API_KEY' : 'Could not load matches right now.' }, 200);
  }
}
