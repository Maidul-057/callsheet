'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, dhakaDate, fmtTime, FINISHED, LIVE } from '@/lib/client';
import { Logo, TeamLink, StatusPill, Skeleton, ApiNotice, useTick } from '@/components/ui';

function dayLabel(offset, date) {
  if (offset === -1) return 'Yesterday';
  if (offset === 0) return 'Today';
  if (offset === 1) return 'Tomorrow';
  return new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
}

export default function Home() {
  const [me, setMe] = useState(null);
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState(null);
  const [side, setSide] = useState(null);
  useTick(60000);

  const date = dhakaDate(offset);

  const load = useCallback(async () => {
    setData(null);
    const d = await api(`/api/fixtures?date=${date}`).catch((e) => ({ fixtures: [], error: e.message }));
    setData(d);
  }, [date]);

  useEffect(() => { api('/api/auth/me').then(setMe).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api('/api/stats').then(setSide).catch(() => {}); }, []);
  useEffect(() => {
    const live = data?.fixtures?.some((f) => LIVE.includes(f.status));
    if (!live) return;
    const t = setInterval(load, 120000);
    return () => clearInterval(t);
  }, [data, load]);

  const fixtures = data?.fixtures || [];
  const done = fixtures.filter((f) => f.my).length;
  const st = side?.stats;
  const longDate = new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="layout">
      <aside className="col">
        <section className="card">
          <div className="card-h"><h2 className="card-title">Your season</h2></div>
          <div className="kpis">
            <div className="kpi"><span>Points</span><b>{st ? st.points : '–'}</b></div>
            <div className="kpi"><span>Streak</span><b>{st ? st.streak : '–'}</b></div>
            <div className="kpi"><span>Accuracy</span><b>{st?.accuracy != null ? `${st.accuracy}%` : '—'}</b></div>
            <div className="kpi"><span>{offset === 0 ? 'Today' : 'This day'}</span><b>{done}/{fixtures.length}</b></div>
          </div>
          <p className="tiny muted" style={{ margin: '10px 0 0' }}>Results are checked automatically after full time.</p>
        </section>

        <section className="card">
          <div className="card-h">
            <h2 className="card-title">My teams</h2>
            <Link href="/teams" className="small" style={{ fontWeight: 700 }}>+ Add</Link>
          </div>
          {me?.teams?.length ? me.teams.map((t) => (
            <Link key={t.id} href={`/team/${t.id}`} className="list-row">
              <Logo src={t.logo} alt="" size={26} />
              <span style={{ flex: 1, fontWeight: 600 }}>{t.name}</span>
              <span className="tiny muted">Last 5 ›</span>
            </Link>
          )) : <p className="small muted" style={{ margin: 0 }}>No teams yet. Add the teams you follow.</p>}
        </section>

        <section className="card">
          <div className="card-h"><h2 className="card-title">How points work</h2></div>
          <div className="stack small">
            <div className="between"><span>Exact score</span><b>+3</b></div>
            <div className="between"><span>Correct result only</span><b>+1</b></div>
            <div className="between"><span>Upset pick comes true</span><b style={{ color: 'var(--orange)' }}>2x</b></div>
          </div>
          <p className="tiny muted" style={{ margin: '10px 0 0' }}>Predictions lock at kick-off. An upset pick is the result the data model rates least likely.</p>
        </section>
      </aside>

      <main className="col col-main">
        <div className="between" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <div className="eyebrow">{longDate}</div>
            <h1 className="h1" style={{ marginTop: 4 }}>{offset === 0 ? "Today's calls" : `${dayLabel(offset, date)}'s calls`}</h1>
          </div>
          <span className="small muted">{data ? `${fixtures.length} match${fixtures.length === 1 ? '' : 'es'} from your teams` : ''}</span>
        </div>

        <div className="days" role="tablist" aria-label="Day">
          {[-1, 0, 1, 2].map((o) => {
            const d = dhakaDate(o);
            return (
              <button key={o} role="tab" aria-selected={o === offset} className={`day${o === offset ? ' on' : ''}`} onClick={() => setOffset(o)}>
                <span>{dayLabel(o, d)}</span><b>{Number(d.slice(8))}</b>
              </button>
            );
          })}
        </div>

        <ApiNotice error={data?.error} />

        {!data && (<><Skeleton h={120} /><Skeleton h={120} /></>)}

        {data?.noTeams && (
          <div className="card stack" style={{ alignItems: 'flex-start' }}>
            <h2 className="h2">Pick your teams first</h2>
            <p className="muted" style={{ margin: 0 }}>Choose the teams you follow. Every day you will see their matches here.</p>
            <Link href="/teams" className="btn btn-blue">Add teams</Link>
          </div>
        )}

        {data && !data.noTeams && !data.error && fixtures.length === 0 && (
          <div className="card"><p className="muted" style={{ margin: 0 }}>None of your teams play on this day.</p></div>
        )}

        {fixtures.map((f) => {
          const started = Date.now() / 1000 >= f.ts || LIVE.includes(f.status) || FINISHED.includes(f.status);
          return (
            <article key={f.id} className="card match-card">
              <div className="between">
                <span className="row tiny muted" style={{ fontWeight: 700, minWidth: 0 }}>
                  <Logo src={f.league.logo} size={18} alt="" />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.league.name}{f.venue ? ` · ${f.venue}` : ''}</span>
                </span>
                <StatusPill f={f} />
              </div>
              <div className="fx">
                <TeamLink team={f.home} />
                <div className="score">{f.goals.home != null && started ? `${f.goals.home} – ${f.goals.away}` : 'vs'}</div>
                <TeamLink team={f.away} right />
              </div>
              <div className="between" style={{ flexWrap: 'wrap' }}>
                <span>
                  {f.my ? (
                    <span className="row">
                      <span className="pill pill-ok">Your call {f.my.h}–{f.my.a}</span>
                      {f.my.upset && <span className="pill pill-warn">Upset 2x</span>}
                      {f.my.settled && <span className="pill pill-blue">+{f.my.pts} pts</span>}
                    </span>
                  ) : started ? <span className="pill pill-soft">No call made</span> : <span className="pill pill-warn">Not predicted yet</span>}
                </span>
                <Link href={`/match/${f.id}`} className={`btn btn-sm ${!f.my && !started ? 'btn-primary' : ''}`}>
                  {!f.my && !started ? 'Make your prediction' : 'Open match'}
                </Link>
              </div>
            </article>
          );
        })}
      </main>

      <aside className="col">
        <section className="card">
          <div className="card-h"><h2 className="card-title">You vs Experts</h2><Link href="/experts" className="tiny">All ›</Link></div>
          {side?.board?.length > 1 ? side.board.slice(0, 5).map((b, i) => (
            <div key={b.name} className="row" style={{ marginTop: i ? 10 : 0 }}>
              <b style={{ width: 18, fontFamily: 'var(--display)' }} className="muted">{i + 1}</b>
              <div style={{ flex: 1 }}>
                <div className="between small"><span style={{ fontWeight: b.you ? 800 : 600 }}>{b.name}</span><b>{b.pts}</b></div>
                <div className="meter" style={{ marginTop: 5 }}><div style={{ width: `${Math.max(4, (b.pts / Math.max(1, side.board[0].pts)) * 100)}%`, background: b.you ? 'var(--blue)' : 'var(--mid)' }} /></div>
              </div>
            </div>
          )) : <p className="small muted" style={{ margin: 0 }}>Make calls and add expert calls on match pages. After full time the table fills in.</p>}
        </section>

        <section className="card">
          <div className="card-h"><h2 className="card-title">Your blind spots</h2></div>
          {st?.blindSpots?.length ? st.blindSpots.slice(0, 3).map((t) => (
            <div key={t.id} className="between small" style={{ padding: '4px 0' }}>
              <span>{t.name} games</span>
              <b style={{ color: t.pct < 50 ? 'var(--orange)' : 'var(--green)' }}>{t.pct < 50 ? `${100 - t.pct}% wrong` : `${t.pct}% right`}</b>
            </div>
          )) : <p className="small muted" style={{ margin: 0 }}>Shows up after you have 2+ results for a team.</p>}
        </section>

        <section className="card">
          <div className="card-h"><h2 className="card-title">Look back</h2><Link href="/stats" className="tiny">More ›</Link></div>
          {st?.lookBack?.[0] ? (() => {
            const p = st.lookBack[0];
            return (
              <div className="stack">
                <span className="tiny muted">{p.home.name} {p.final.home}–{p.final.away} {p.away.name}</span>
                <div className="between" style={{ background: 'var(--soft)', borderRadius: 12, padding: '10px 12px' }}>
                  <span className="small">You said <b>{p.h}–{p.a}</b></span>
                  <b style={{ color: p.pts ? 'var(--green)' : 'var(--orange)' }}>+{p.pts}</b>
                </div>
                {p.note && <p className="small muted" style={{ margin: 0 }}>Your note: “{p.note}”</p>}
              </div>
            );
          })() : <p className="small muted" style={{ margin: 0 }}>After a match ends, your call and your note show up here next to the result.</p>}
        </section>

        <section className="card">
          <div className="card-h"><h2 className="card-title">Friends league</h2><Link href="/league" className="tiny">Open ›</Link></div>
          {side?.leagueTop ? (
            <>
              <div className="tiny muted" style={{ marginBottom: 6 }}>{side.leagueTop.name}</div>
              {side.leagueTop.rows.map((r, i) => (
                <div key={r.uid} className="between small" style={{ padding: '4px 0' }}><span><b>{i + 1}</b>&nbsp; {r.name}</span><b>{r.pts}</b></div>
              ))}
            </>
          ) : (
            <Link href="/league" className="btn btn-sm" style={{ width: '100%' }}>+ Create or join a league</Link>
          )}
        </section>
      </aside>
    </div>
  );
}
