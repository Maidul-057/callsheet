import { getDb } from '@/lib/db';
import { json } from '@/lib/auth';
import { settleDue } from '@/lib/settle';
import { fixturesByDate, fixturesByIds, dhakaDate, simplify } from '@/lib/football';
import { pushToUser } from '@/lib/push';

// Called every 10-15 minutes by cron-job.org (and once a day by Vercel cron).
export async function GET(req) {
  const url = new URL(req.url);
  const auth = req.headers.get('authorization');
  const key = url.searchParams.get('key');
  const secret = process.env.CRON_SECRET;
  if (!secret || (key !== secret && auth !== `Bearer ${secret}`)) return json({ error: 'Not allowed' }, 401);

  const out = { settle: await settleDue({ force: true }).catch((e) => String(e)) };
  const db = await getDb();
  const users = await db.collection('users').find({ 'teams.0': { $exists: true } }, { projection: { teams: 1 } }).toArray();
  if (!users.length) return json(out);

  const now = Date.now() / 1000;
  let fixtures = [];
  try {
    fixtures = [...(await fixturesByDate(dhakaDate(0))), ...(await fixturesByDate(dhakaDate(1)))];
  } catch (e) {
    out.error = String(e.message || e);
    return json(out);
  }
  const followed = new Set(users.flatMap((u) => u.teams.map((t) => t.id)));
  const soon = fixtures.filter((f) => (followed.has(f.home.id) || followed.has(f.away.id)) && f.ts - now > 0 && f.ts - now <= 75 * 60);

  let lineupsReady = new Set();
  if (soon.length) {
    const live = await fixturesByIds(soon.map((f) => f.id)).catch(() => []);
    lineupsReady = new Set(live.filter((f) => (f.lineups || []).length >= 2).map((f) => f.fixture.id));
  }

  let reminders = 0, lineups = 0;
  for (const u of users) {
    const uid = String(u._id);
    const mine = new Set(u.teams.map((t) => t.id));
    for (const f of soon) {
      if (!mine.has(f.home.id) && !mine.has(f.away.id)) continue;
      const alert = await db.collection('alerts').findOne({ userId: uid, fixtureId: f.id });
      const mins = Math.round((f.ts - now) / 60);
      if (alert?.remind !== false && mins <= 65) {
        const fresh = await db.collection('sent').updateOne(
          { userId: uid, fixtureId: f.id, type: 'remind' }, { $setOnInsert: { at: new Date() } }, { upsert: true });
        if (fresh.upsertedCount) {
          const pred = await db.collection('predictions').findOne({ userId: uid, fixtureId: f.id });
          await pushToUser(uid, {
            title: `${f.home.name} vs ${f.away.name} in ${mins} min`,
            body: pred ? `Your call: ${pred.h}-${pred.a}. You can still change it before kick-off.` : 'You have not made your call yet. Make your prediction now.',
            url: `/match/${f.id}`
          });
          reminders++;
        }
      }
      if (alert?.lineup !== false && lineupsReady.has(f.id)) {
        const fresh = await db.collection('sent').updateOne(
          { userId: uid, fixtureId: f.id, type: 'lineup' }, { $setOnInsert: { at: new Date() } }, { upsert: true });
        if (fresh.upsertedCount) {
          await pushToUser(uid, {
            title: `Line-ups are out: ${f.home.name} vs ${f.away.name}`,
            body: 'Check the starting XIs and update your call before kick-off.',
            url: `/match/${f.id}`
          });
          lineups++;
        }
      }
    }
  }
  return json({ ...out, soon: soon.length, reminders, lineups });
}
