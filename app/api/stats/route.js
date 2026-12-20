import { getDb } from '@/lib/db';
import { getSession, json, unauthorized } from '@/lib/auth';
import { userStats, expertsBoard, leagueBoard } from '@/lib/stats';
import { settleDue } from '@/lib/settle';

export async function GET() {
  const s = await getSession();
  if (!s) return unauthorized();
  await settleDue().catch(() => {});
  const [stats, board, weekBoard] = await Promise.all([
    userStats(s.uid),
    expertsBoard(s.uid),
    expertsBoard(s.uid, Date.now() / 1000 - 7 * 86400)
  ]);
  const db = await getDb();
  const league = await db.collection('leagues').findOne({ members: s.uid }, { sort: { createdAt: 1 } });
  const leagueTop = league ? { name: league.name, rows: (await leagueBoard(league)).slice(0, 5) } : null;
  const { weekFixtureIds, ...rest } = stats;
  return json({ stats: rest, board, weekBoard, leagueTop });
}
