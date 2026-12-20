'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { Logo, ApiNotice } from '@/components/ui';

export default function TeamsPage() {
  const [teams, setTeams] = useState(null);
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);

  useEffect(() => { api('/api/auth/me').then((m) => setTeams(m.teams)).catch(() => {}); }, []);

  function search(v) {
    setQ(v); setErr('');
    clearTimeout(timer.current);
    if (v.trim().length < 3) { setResults([]); return; }
    timer.current = setTimeout(async () => {
      setBusy(true);
      try { setResults((await api(`/api/teams/search?q=${encodeURIComponent(v.trim())}`)).results); }
      catch (e) { setErr(e.message); }
      setBusy(false);
    }, 600);
  }

  async function add(t) {
    const r = await api('/api/teams', { method: 'POST', body: t }).catch((e) => ({ error: e.message }));
    if (r.teams) setTeams(r.teams); else setErr(r.error);
  }
  async function remove(id) {
    const r = await api(`/api/teams?id=${id}`, { method: 'DELETE' });
    setTeams(r.teams);
  }
  const followed = new Set((teams || []).map((t) => t.id));

  return (
    <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}>
      <div>
        <div className="eyebrow">My teams</div>
        <h1 className="h1" style={{ marginTop: 4 }}>Pick the teams you follow</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>Every day, their matches show up on the Today page.</p>
      </div>

      <section className="card stack">
        <label className="field">Search a team (3+ letters)
          <input className="input" value={q} onChange={(e) => search(e.target.value)} placeholder="e.g. Liverpool, Barcelona, Al Ahli" />
        </label>
        {busy && <div className="small muted">Searching…</div>}
        {err && <ApiNotice error={err.includes('key') ? 'NO_API_KEY' : err} />}
        {results.map((t) => (
          <div key={t.id} className="list-row">
            <Logo src={t.logo} alt="" size={30} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{t.name}</div>
              <div className="tiny muted">{t.country}</div>
            </div>
            {followed.has(t.id)
              ? <span className="pill pill-ok">Following</span>
              : <button className="btn btn-sm btn-blue" onClick={() => add(t)}>+ Follow</button>}
          </div>
        ))}
      </section>

      <section className="card">
        <div className="card-h"><h2 className="card-title">Following ({teams?.length || 0})</h2></div>
        {teams?.length ? teams.map((t) => (
          <div key={t.id} className="list-row">
            <Logo src={t.logo} alt="" size={30} />
            <Link href={`/team/${t.id}`} style={{ flex: 1, fontWeight: 700, color: 'var(--ink)' }}>{t.name}</Link>
            <button className="btn btn-sm btn-ghost" onClick={() => remove(t.id)}>Remove</button>
          </div>
        )) : <p className="small muted" style={{ margin: 0 }}>You are not following any team yet.</p>}
        {teams?.length > 0 && <Link href="/" className="btn btn-primary" style={{ marginTop: 14 }}>Go to today's matches</Link>}
      </section>
    </div>
  );
}
