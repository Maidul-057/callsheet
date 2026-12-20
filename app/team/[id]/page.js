'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, fmtDate, fmtTime, FINISHED } from '@/lib/client';
import { Logo, Skeleton, ApiNotice, FormDot } from '@/components/ui';

export default function TeamPage() {
  const { id } = useParams();
  const tid = Number(id);
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [me, setMe] = useState(null);

  useEffect(() => {
    api(`/api/team/${id}`).then(setD).catch((e) => setErr(e.data?.error || e.message));
    api('/api/auth/me').then(setMe).catch(() => {});
  }, [id]);

  if (err) return <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}><ApiNotice error={err} /></div>;
  if (!d) return <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}><Skeleton h={140} /><Skeleton h={400} /></div>;

  const following = me?.teams?.some((t) => t.id === tid);
  async function follow() {
    const r = await api('/api/teams', { method: 'POST', body: { id: d.team.id, name: d.team.name, logo: d.team.logo } });
    setMe((m) => ({ ...m, teams: r.teams }));
  }
  const res = (m) => {
    if (!FINISHED.includes(m.status)) return null;
    const mine = m.home.id === tid ? m.goals.home : m.goals.away;
    const th = m.home.id === tid ? m.goals.away : m.goals.home;
    return mine > th ? 'W' : mine < th ? 'L' : 'D';
  };
  const form = d.last.map(res);
  const gf = d.last.reduce((t, m) => t + ((m.home.id === tid ? m.goals.home : m.goals.away) || 0), 0);
  const ga = d.last.reduce((t, m) => t + ((m.home.id === tid ? m.goals.away : m.goals.home) || 0), 0);

  return (
    <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}>
      <section className="card between" style={{ flexWrap: 'wrap' }}>
        <div className="row" style={{ gap: 16 }}>
          <Logo src={d.team.logo} className="logo-lg" size={64} alt="" />
          <div>
            <h1 className="h1" style={{ fontSize: 34 }}>{d.team.name}</h1>
            <div className="small muted">{d.team.country}{d.team.venue ? ` · ${d.team.venue}` : ''}</div>
          </div>
        </div>
        {me && (following ? <span className="pill pill-ok">Following</span> : <button className="btn btn-blue" onClick={follow}>+ Follow</button>)}
      </section>

      <section className="card">
        <div className="card-h">
          <h2 className="card-title">Last 5 matches</h2>
          <div className="row" style={{ gap: 4 }}>{form.map((r, i) => <FormDot key={i} r={r} />)}</div>
        </div>
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginBottom: 12 }}>
          <div className="kpi"><span>Wins</span><b>{form.filter((r) => r === 'W').length}</b></div>
          <div className="kpi"><span>Draws</span><b>{form.filter((r) => r === 'D').length}</b></div>
          <div className="kpi"><span>Scored</span><b>{gf}</b></div>
          <div className="kpi"><span>Conceded</span><b>{ga}</b></div>
        </div>
        {d.last.map((m) => {
          const r = res(m);
          return (
            <Link key={m.id} href={`/match/${m.id}`} className="list-row" style={{ alignItems: 'flex-start' }}>
              <FormDot r={r} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <span className="row" style={{ gap: 6, fontWeight: m.home.id === tid ? 800 : 500 }}><Logo src={m.home.logo} size={20} alt="" />{m.home.name}</span>
                  <b style={{ fontFamily: 'var(--display)' }}>{m.goals.home ?? '–'} – {m.goals.away ?? '–'}</b>
                  <span className="row" style={{ gap: 6, fontWeight: m.away.id === tid ? 800 : 500 }}><Logo src={m.away.logo} size={20} alt="" />{m.away.name}</span>
                </div>
                <div className="tiny muted" style={{ marginTop: 3 }}>
                  {fmtDate(m.ts, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · {m.league.name}{m.league.round ? ` · ${m.league.round}` : ''}{m.venue ? ` · ${m.venue}` : ''}
                </div>
              </div>
              <span className="tiny" style={{ fontWeight: 700 }}>Details ›</span>
            </Link>
          );
        })}
      </section>

      {d.next.length > 0 && (
        <section className="card">
          <div className="card-h"><h2 className="card-title">Next matches</h2></div>
          {d.next.map((m) => (
            <Link key={m.id} href={`/match/${m.id}`} className="list-row">
              <span className="small muted" style={{ width: 110 }}>{fmtDate(m.ts, { weekday: 'short', day: 'numeric', month: 'short' })} {fmtTime(m.ts)}</span>
              <span style={{ flex: 1, fontWeight: 600 }}>{m.home.name} vs {m.away.name}</span>
              <span className="tiny muted">{m.league.name}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
