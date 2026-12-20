import { getDb } from './db';
import { ObjectId } from 'mongodb';

const norm = (s) => String(s || '').trim();

export async function userStats(uid) {
  const db = await getDb();
  const all = await db.collection('predictions').find({ userId: uid }).sort({ ts: -1 }).toArray();
  const settled = all.filter((p) => p.settled && !p.void);
  const points = settled.reduce((t, p) => t + (p.pts || 0), 0);
  const correct = settled.filter((p) => p.correct).length;
  const exact = settled.filter((p) => p.exact).length;
  let streak = 0;
  for (const p of settled) { if (p.pts > 0) streak++; else break; }

  const leagueMap = new Map();
  const teamMap = new Map();
  for (const p of settled) {
    const lk = p.league?.name || 'Other';
    const l = leagueMap.get(lk) || { name: lk, n: 0, ok: 0 };
    l.n++; if (p.correct) l.ok++;
    leagueMap.set(lk, l);
    for (const t of [p.home, p.away]) {
      if (!t) continue;
      const m = teamMap.get(t.id) || { id: t.id, name: t.name, logo: t.logo, n: 0, ok: 0 };
      m.n++; if (p.correct) m.ok++;
      teamMap.set(t.id, m);
    }
  }
  const leagues = [...leagueMap.values()].map((l) => ({ ...l, pct: Math.round((l.ok / l.n) * 100) })).sort((a, b) => b.n - a.n);
  const teams = [...teamMap.values()].filter((t) => t.n >= 2).map((t) => ({ ...t, pct: Math.round((t.ok / t.n) * 100) }));
  const blindSpots = [...teams].sort((a, b) => a.pct - b.pct || b.n - a.n).slice(0, 4);
  const strengths = [...teams].sort((a, b) => b.pct - a.pct || b.n - a.n).slice(0, 3);

  const lookBack = settled.slice(0, 12).map((p) => ({
    fixtureId: p.fixtureId, home: p.home, away: p.away, league: p.league, ts: p.ts,
    h: p.h, a: p.a, final: p.final, pts: p.pts, note: p.note, exact: p.exact, correct: p.correct, upset: p.upset
  }));

  const weekAgo = Date.now() / 1000 - 7 * 86400;
  const week = settled.filter((p) => p.ts >= weekAgo);

  return {
    points, count: settled.length, pending: all.length - settled.length - all.filter((p) => p.void).length,
    accuracy: settled.length ? Math.round((correct / settled.length) * 100) : null,
    exact, streak, leagues, blindSpots, strengths, lookBack,
    weekPoints: week.reduce((t, p) => t + (p.pts || 0), 0), weekCount: week.length,
    weekFixtureIds: week.map((p) => p.fixtureId)
  };
}

// "You vs Experts": only matches that you predicted and that are settled, so
// everyone is compared on the same games.
export async function expertsBoard(uid, sinceTs = 0) {
  const db = await getDb();
  const mine = await db.collection('predictions')
    .find({ userId: uid, settled: true, void: { $ne: true }, ts: { $gte: sinceTs } }).toArray();
  const ids = mine.map((p) => p.fixtureId);
  const you = { name: 'You', pts: mine.reduce((t, p) => t + (p.pts || 0), 0), n: mine.length, exact: mine.filter((p) => p.exact).length, you: true };
  const modelGames = mine.filter((p) => p.modelCorrect !== null && p.modelCorrect !== undefined);
  const model = { name: 'Data model', pts: modelGames.filter((p) => p.modelCorrect).length, n: modelGames.length, exact: 0, model: true };
  const exps = ids.length
    ? await db.collection('experts').find({ fixtureId: { $in: ids }, settled: true, void: { $ne: true } }).toArray()
    : [];
  const bySource = new Map();
  for (const e of exps) {
    const key = norm(e.source).toLowerCase();
    const s = bySource.get(key) || { name: norm(e.source), pts: 0, n: 0, exact: 0, seen: new Set() };
    if (s.seen.has(e.fixtureId)) continue;
    s.seen.add(e.fixtureId);
    s.pts += e.pts || 0; s.n++; if (e.exact) s.exact++;
    bySource.set(key, s);
  }
  const rows = [you, model, ...[...bySource.values()].map(({ seen, ...r }) => r)]
    .filter((r) => r.you || r.n > 0)
    .sort((a, b) => b.pts - a.pts || (a.you ? -1 : 1));
  return rows;
}

export async function leagueBoard(league) {
  const db = await getDb();
  const ids = league.members.map((m) => new ObjectId(m));
  const users = await db.collection('users').find({ _id: { $in: ids } }, { projection: { name: 1 } }).toArray();
  const agg = await db.collection('predictions').aggregate([
    { $match: { userId: { $in: league.members }, settled: true, void: { $ne: true } } },
    { $group: { _id: '$userId', pts: { $sum: '$pts' }, n: { $sum: 1 }, exact: { $sum: { $cond: ['$exact', 1, 0] } } } }
  ]).toArray();
  const byId = new Map(agg.map((a) => [a._id, a]));
  return users.map((u) => {
    const a = byId.get(String(u._id)) || { pts: 0, n: 0, exact: 0 };
    return { uid: String(u._id), name: u.name, pts: a.pts, n: a.n, exact: a.exact };
  }).sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name));
}
