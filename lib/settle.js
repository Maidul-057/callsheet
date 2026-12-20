import { getDb } from './db';
import { fixturesByIds, simplify, FINISHED, VOID, scoreCall, modelPick, resultOf } from './football';

// Checks results for predictions and expert calls whose match should be over,
// then gives points. Runs from the cron job and, at most every 10 minutes,
// when someone opens a page.
export async function settleDue({ force = false } = {}) {
  const db = await getDb();
  const meta = db.collection('meta');
  const now = Date.now();
  if (!force) {
    const last = await meta.findOne({ _id: 'settle' });
    if (last && now - last.at < 10 * 60 * 1000) return { skipped: true };
  }
  await meta.updateOne({ _id: 'settle' }, { $set: { at: now } }, { upsert: true });

  const cutoff = Math.floor(now / 1000) - 110 * 60;
  const preds = await db.collection('predictions')
    .find({ settled: { $ne: true }, ts: { $lt: cutoff } }, { projection: { fixtureId: 1 } })
    .limit(500).toArray();
  const exps = await db.collection('experts')
    .find({ settled: { $ne: true }, ts: { $lt: cutoff } }, { projection: { fixtureId: 1 } })
    .limit(500).toArray();
  const ids = [...new Set([...preds, ...exps].map((p) => p.fixtureId))].slice(0, 40);
  if (!ids.length) return { settled: 0 };

  let settled = 0;
  for (let i = 0; i < ids.length; i += 20) {
    const chunk = ids.slice(i, i + 20);
    const raw = await fixturesByIds(chunk, 600).catch(() => []);
    for (const r of raw) {
      const f = simplify(r);
      if (VOID.includes(f.status)) {
        await db.collection('predictions').updateMany({ fixtureId: f.id }, { $set: { settled: true, void: true, pts: 0 } });
        await db.collection('experts').updateMany({ fixtureId: f.id }, { $set: { settled: true, void: true, pts: 0 } });
        continue;
      }
      if (!FINISHED.includes(f.status) || f.goals.home == null) continue;
      const goals = f.goals;
      const ps = await db.collection('predictions').find({ fixtureId: f.id, settled: { $ne: true } }).toArray();
      for (const p of ps) {
        const s = scoreCall(p.h, p.a, goals, p.upset);
        const pick = modelPick(p.model);
        await db.collection('predictions').updateOne({ _id: p._id }, {
          $set: {
            settled: true, final: goals, pts: s.pts, exact: s.exact, correct: s.correct,
            modelCorrect: pick ? pick === resultOf(goals.home, goals.away) : null,
            settledAt: new Date()
          }
        });
        settled++;
      }
      const es = await db.collection('experts').find({ fixtureId: f.id, settled: { $ne: true } }).toArray();
      for (const e of es) {
        const s = scoreCall(e.h, e.a, goals, false);
        await db.collection('experts').updateOne({ _id: e._id }, {
          $set: { settled: true, final: goals, pts: s.pts, exact: s.exact, correct: s.correct }
        });
      }
    }
  }
  return { settled };
}
