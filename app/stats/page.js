'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, fmtDate } from '@/lib/client';
import { Skeleton, Logo } from '@/components/ui';

export default function StatsPage() {
  const [d, setD] = useState(null);
  useEffect(() => { api('/api/stats').then(setD).catch(() => {}); }, []);
  if (!d) return <div className="col" style={{ maxWidth: 1000, margin: '0 auto' }}><Skeleton h={160} /><Skeleton h={300} /></div>;
  const s = d.stats;

  return (
    <div className="col" style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div>
        <div className="eyebrow">Stats</div>
        <h1 className="h1" style={{ marginTop: 4 }}>Your prediction record</h1>
      </div>

      <section className="kpis" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
        <div className="kpi card"><span>Points</span><b>{s.points}</b></div>
        <div className="kpi card"><span>Accuracy</span><b>{s.accuracy != null ? `${s.accuracy}%` : '—'}</b></div>
        <div className="kpi card"><span>Exact scores</span><b>{s.exact} / {s.count}</b></div>
        <div className="kpi card"><span>Streak</span><b>{s.streak}</b></div>
        <div className="kpi card"><span>This week</span><b>{s.weekPoints} pts</b></div>
        <div className="kpi card"><span>Waiting for result</span><b>{s.pending}</b></div>
      </section>

      <div className="layout" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
        <section className="card">
          <div className="card-h"><h2 className="card-title">Accuracy by league</h2></div>
          {s.leagues.length ? s.leagues.map((l) => (
            <div key={l.name} className="row small" style={{ padding: '6px 0' }}>
              <span style={{ width: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</span>
              <div className="meter" style={{ flex: 1, height: 8 }}><div style={{ width: `${l.pct}%`, background: 'var(--green)' }} /></div>
              <b style={{ width: 70, textAlign: 'right' }}>{l.pct}% <span className="muted tiny">({l.n})</span></b>
            </div>
          )) : <p className="small muted" style={{ margin: 0 }}>No results yet.</p>}
        </section>

        <section className="card">
          <div className="card-h"><h2 className="card-title">Your blind spots</h2></div>
          {s.blindSpots.length ? s.blindSpots.map((t) => (
            <div key={t.id} className="row small" style={{ padding: '6px 0' }}>
              <Logo src={t.logo} size={22} alt="" />
              <span style={{ flex: 1 }}>{t.name} games</span>
              <b style={{ color: t.pct < 50 ? 'var(--orange)' : 'var(--green)' }}>{t.pct < 50 ? `${100 - t.pct}% wrong` : `${t.pct}% right`}</b>
              <span className="tiny muted">({t.n})</span>
            </div>
          )) : <p className="small muted" style={{ margin: 0 }}>Needs 2+ results with the same team.</p>}
          {s.strengths.length > 0 && <div className="tiny muted" style={{ marginTop: 10 }}>Best read: {s.strengths.map((t) => `${t.name} (${t.pct}%)`).join(', ')}</div>}
        </section>
      </div>

      <section className="card">
        <div className="card-h"><h2 className="card-title">Look back: your calls and notes</h2></div>
        {s.lookBack.length ? s.lookBack.map((p) => (
          <Link key={p.fixtureId} href={`/match/${p.fixtureId}`} className="list-row" style={{ alignItems: 'flex-start' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{p.home.name} {p.final?.home}–{p.final?.away} {p.away.name}</div>
              <div className="tiny muted">{fmtDate(p.ts)} · {p.league?.name} · you said {p.h}–{p.a}{p.upset ? ' (upset pick)' : ''}</div>
              {p.note && <div className="small" style={{ marginTop: 4 }}>“{p.note}” <b style={{ color: p.correct ? 'var(--green)' : 'var(--orange)' }}>{p.correct ? 'Reason held up.' : 'Did not hold up.'}</b></div>}
            </div>
            <b style={{ fontFamily: 'var(--display)', fontSize: 20, color: p.pts ? 'var(--green)' : 'var(--muted)' }}>+{p.pts}</b>
          </Link>
        )) : <p className="small muted" style={{ margin: 0 }}>After your first match ends, your call and note show here next to the result.</p>}
      </section>
    </div>
  );
}
