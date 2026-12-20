import { apiGet } from './apiFootball';
import { getDb } from './db';

export const TZ = 'Asia/Dhaka';
export const FINISHED = ['FT', 'AET', 'PEN'];
export const VOID = ['PST', 'CANC', 'ABD', 'AWD', 'WO'];
export const LIVE = ['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE', 'INT', 'SUSP'];

export function dhakaDate(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 86400e3).toLocaleDateString('en-CA', { timeZone: TZ });
}

export function simplify(f) {
  return {
    id: f.fixture.id,
    date: f.fixture.date,
    ts: f.fixture.timestamp,
    status: f.fixture.status?.short,
    statusLong: f.fixture.status?.long,
    elapsed: f.fixture.status?.elapsed ?? null,
    venue: f.fixture.venue?.name || null,
    city: f.fixture.venue?.city || null,
    referee: f.fixture.referee || null,
    league: {
      id: f.league?.id, name: f.league?.name, logo: f.league?.logo,
      country: f.league?.country, round: f.league?.round, season: f.league?.season
    },
    home: { id: f.teams.home.id, name: f.teams.home.name, logo: f.teams.home.logo, winner: f.teams.home.winner },
    away: { id: f.teams.away.id, name: f.teams.away.name, logo: f.teams.away.logo, winner: f.teams.away.winner },
    goals: { home: f.goals?.home ?? null, away: f.goals?.away ?? null }
  };
}

export async function fixturesByDate(date) {
  const today = dhakaDate(0);
  const ttl = date < today ? 3 * 86400 : 6 * 3600;
  const list = await apiGet('/fixtures', { date, timezone: TZ }, ttl);
  return list.map(simplify);
}

// Live scores and line-ups for the matches of every user's teams that are
// near kick-off or being played. One shared request keeps the daily quota low.
export async function fixturesByIds(ids, ttl = 300) {
  if (!ids.length) return [];
  const sorted = [...new Set(ids)].sort((a, b) => a - b).slice(0, 20);
  return apiGet('/fixtures', { ids: sorted.join('-'), timezone: TZ }, ttl);
}

export async function allFollowedTeamIds() {
  const db = await getDb();
  const ids = await db.collection('users').distinct('teams.id');
  return new Set(ids);
}

export function isActiveWindow(fx, now = Date.now() / 1000) {
  if (FINISHED.includes(fx.status) || VOID.includes(fx.status)) return false;
  return fx.ts - 75 * 60 <= now && now <= fx.ts + 150 * 60;
}

export async function withLiveOverlay(fixtures) {
  const followed = await allFollowedTeamIds();
  const relevantToday = await fixturesByDate(dhakaDate(0)).catch(() => []);
  const active = relevantToday
    .filter((f) => followed.has(f.home.id) || followed.has(f.away.id))
    .filter((f) => isActiveWindow(f))
    .map((f) => f.id);
  if (!active.length) return fixtures;
  const live = await fixturesByIds(active).catch(() => []);
  const byId = new Map(live.map((f) => [f.fixture.id, simplify(f)]));
  return fixtures.map((f) => byId.get(f.id) || f);
}

export async function getFixture(id) {
  const list = await apiGet('/fixtures', { id, timezone: TZ }, 120, (data) => {
    const s = data?.[0]?.fixture?.status?.short;
    if (FINISHED.includes(s) || VOID.includes(s)) return 7 * 86400;
    const ts = data?.[0]?.fixture?.timestamp || 0;
    const now = Date.now() / 1000;
    if (ts - now > 3 * 3600) return 3 * 3600;
    return 120;
  });
  return list[0] || null;
}

export async function getH2H(a, b) {
  const list = await apiGet('/fixtures/headtohead', { h2h: `${a}-${b}`, last: 10, timezone: TZ }, 86400);
  return list.map(simplify).sort((x, y) => y.ts - x.ts);
}

export async function getLastFive(teamId) {
  const list = await apiGet('/fixtures', { team: teamId, last: 5, timezone: TZ }, 6 * 3600);
  return list.map(simplify).sort((x, y) => y.ts - x.ts);
}

export async function getNextFixtures(teamId) {
  const list = await apiGet('/fixtures', { team: teamId, next: 3, timezone: TZ }, 6 * 3600);
  return list.map(simplify);
}

export async function getModel(fixtureId) {
  try {
    const list = await apiGet('/predictions', { fixture: fixtureId }, 6 * 3600);
    const p = list?.[0]?.predictions;
    if (!p?.percent) return null;
    const num = (s) => parseFloat(String(s).replace('%', '')) || 0;
    return {
      home: num(p.percent.home),
      draw: num(p.percent.draw),
      away: num(p.percent.away),
      advice: p.advice || null
    };
  } catch {
    return null;
  }
}

export async function getInjuries(fixtureId) {
  try {
    const list = await apiGet('/injuries', { fixture: fixtureId }, 3 * 3600);
    return list.map((i) => ({
      teamId: i.team?.id,
      player: i.player?.name,
      type: i.player?.type,
      reason: i.player?.reason
    }));
  } catch {
    return [];
  }
}

export async function searchTeams(q) {
  const list = await apiGet('/teams', { search: q }, 7 * 86400);
  return list.slice(0, 20).map((t) => ({
    id: t.team.id, name: t.team.name, logo: t.team.logo, country: t.team.country
  }));
}

export async function getTeam(id) {
  const list = await apiGet('/teams', { id }, 30 * 86400);
  const t = list?.[0];
  if (!t) return null;
  return {
    id: t.team.id, name: t.team.name, logo: t.team.logo, country: t.team.country,
    founded: t.team.founded, venue: t.venue?.name || null
  };
}

export function resultOf(h, a) {
  if (h > a) return 'H';
  if (h < a) return 'A';
  return 'D';
}

export function modelPick(model) {
  if (!model) return null;
  const arr = [['H', model.home], ['D', model.draw], ['A', model.away]];
  arr.sort((x, y) => y[1] - x[1]);
  return arr[0][0];
}

export function isUpset(model, h, a) {
  if (!model) return false;
  const r = resultOf(h, a);
  const val = { H: model.home, D: model.draw, A: model.away };
  const min = Math.min(model.home, model.draw, model.away);
  const others = Object.entries(val).filter(([k]) => k !== r).map(([, v]) => v);
  return val[r] === min && others.every((v) => v > min);
}

export function scoreCall(h, a, goals, upset = false) {
  const exact = h === goals.home && a === goals.away;
  const correct = resultOf(h, a) === resultOf(goals.home, goals.away);
  let pts = exact ? 3 : correct ? 1 : 0;
  if (pts > 0 && upset) pts *= 2;
  return { pts, exact, correct };
}
