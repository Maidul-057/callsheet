import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { getFixture, simplify, getH2H, getLastFive, getModel, getInjuries } from '@/lib/football';

export async function GET(req, { params }) {
  const s = await getSession();
  if (!s) return unauthorized();
  const { id } = await params;
  const fid = Number(id);
  if (!fid) return json({ error: 'Bad match id' }, 400);
  let raw;
  try {
    raw = await getFixture(fid);
  } catch (e) {
    return json({ error: e.code === 'NO_API_KEY' ? 'NO_API_KEY' : 'Could not load this match.' }, 503);
  }
  if (!raw) return json({ error: 'Match not found' }, 404);
  const fx = simplify(raw);
  const [h2h, lastHome, lastAway, model, injuries] = await Promise.all([
    getH2H(fx.home.id, fx.away.id).catch(() => []),
    getLastFive(fx.home.id).catch(() => []),
    getLastFive(fx.away.id).catch(() => []),
    getModel(fid),
    getInjuries(fid)
  ]);
  const db = await getDb();
  const mine = await db.collection('predictions').findOne({ userId: s.uid, fixtureId: fid });
  const alert = await db.collection('alerts').findOne({ userId: s.uid, fixtureId: fid });
  const started = Date.now() / 1000 >= fx.ts;
  const reveal = !!mine || started;
  const expertDocs = await db.collection('experts').find({ fixtureId: fid }).sort({ createdAt: 1 }).toArray();
  const experts = reveal
    ? expertDocs.map((e) => ({
        id: String(e._id), source: e.source, h: e.h, a: e.a, link: e.link || null,
        addedByName: e.addedByName, mineAdded: e.addedBy === s.uid, pts: e.pts ?? null, settled: !!e.settled
      }))
    : [];

  const events = (raw.events || [])
    .filter((e) => e.type === 'Goal' || (e.type === 'Card' && e.detail === 'Red Card'))
    .map((e) => ({
      minute: e.time?.elapsed, extra: e.time?.extra, teamId: e.team?.id, player: e.player?.name,
      type: e.type, detail: e.detail
    }));
  const lineups = (raw.lineups || []).map((l) => ({
    teamId: l.team?.id, formation: l.formation, coach: l.coach?.name,
    xi: (l.startXI || []).map((p) => ({ name: p.player?.name, number: p.player?.number, pos: p.player?.pos }))
  }));
  const pick = ['Ball Possession', 'Total Shots', 'Shots on Goal', 'Corner Kicks', 'expected_goals'];
  const statistics = (raw.statistics || []).length === 2
    ? pick.map((name) => ({
        name: name === 'expected_goals' ? 'xG' : name,
        home: raw.statistics[0].statistics.find((x) => x.type === name)?.value ?? null,
        away: raw.statistics[1].statistics.find((x) => x.type === name)?.value ?? null
      })).filter((r) => r.home !== null || r.away !== null)
    : [];

  return json({
    fixture: fx, events, lineups, statistics, h2h, lastHome, lastAway, model, injuries,
    mine: mine ? {
      h: mine.h, a: mine.a, conf: mine.conf, note: mine.note || '', upset: !!mine.upset,
      settled: !!mine.settled, pts: mine.pts ?? null, exact: !!mine.exact, correct: !!mine.correct, void: !!mine.void
    } : null,
    alert: { remind: alert?.remind !== false, lineup: alert?.lineup !== false },
    reveal, expertCount: expertDocs.length, experts, started
  });
}
