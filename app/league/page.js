'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { Skeleton } from '@/components/ui';

export default function LeaguePage() {
  const [d, setD] = useState(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState('');

  const load = () => api('/api/league').then(setD).catch(() => setD({ leagues: [] }));
  useEffect(() => { load(); }, []);

  async function create(e) {
    e.preventDefault(); setMsg('');
    try { await api('/api/league', { method: 'POST', body: { name } }); setName(''); load(); } catch (er) { setMsg(er.message); }
  }
  async function join(e) {
    e.preventDefault(); setMsg('');
    try { const r = await api('/api/league/join', { method: 'POST', body: { code } }); setCode(''); setMsg(`You joined ${r.name}.`); load(); } catch (er) { setMsg(er.message); }
  }
  async function leave(id) {
    if (!confirm('Leave this league?')) return;
    await api('/api/league/leave', { method: 'POST', body: { id } }); load();
  }
  function copy(l) {
    const text = `Join my football prediction league "${l.name}" on Callsheet: ${location.origin}/signup — then go to Friends League and enter code ${l.code}`;
    navigator.clipboard?.writeText(text).then(() => { setCopied(l.id); setTimeout(() => setCopied(''), 2000); });
  }

  return (
    <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}>
      <div>
        <div className="eyebrow">Friends league</div>
        <h1 className="h1" style={{ marginTop: 4 }}>Play against your friends</h1>
        <p className="muted" style={{ margin: '8px 0 0' }}>Make a league, share the code, and the table ranks everyone by points.</p>
      </div>

      <div className="layout" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <form className="card stack" onSubmit={create}>
          <h2 className="card-title">Create a league</h2>
          <input className="input" placeholder="League name, e.g. SUST Hall Boys" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required aria-label="League name" />
          <button className="btn btn-blue">Create</button>
        </form>
        <form className="card stack" onSubmit={join}>
          <h2 className="card-title">Join with a code</h2>
          <input className="input" placeholder="6-letter code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} required aria-label="League code" style={{ letterSpacing: '0.2em', fontWeight: 800 }} />
          <button className="btn btn-primary">Join</button>
        </form>
      </div>
      {msg && <div className="notice">{msg}</div>}

      {!d && <Skeleton h={200} />}
      {d?.leagues?.map((l) => (
        <section key={l.id} className="card">
          <div className="card-h" style={{ flexWrap: 'wrap' }}>
            <div>
              <h2 className="h2" style={{ fontSize: 22 }}>{l.name}</h2>
              <div className="tiny muted">Code <b style={{ letterSpacing: '0.15em', color: 'var(--ink)' }}>{l.code}</b> · {l.rows.length} player{l.rows.length === 1 ? '' : 's'}</div>
            </div>
            <div className="row">
              <button className="btn btn-sm" onClick={() => copy(l)}>{copied === l.id ? 'Copied!' : 'Copy invite'}</button>
              <button className="btn btn-sm btn-ghost" onClick={() => leave(l.id)}>Leave</button>
            </div>
          </div>
          {l.rows.map((r, i) => (
            <div key={r.uid} className="list-row" style={{ background: r.uid === d.me ? 'var(--soft)' : 'transparent', borderRadius: 10, paddingLeft: 8, paddingRight: 8 }}>
              <b style={{ width: 22, fontFamily: 'var(--display)' }} className="muted">{i + 1}</b>
              <span style={{ width: 34, height: 34, borderRadius: 999, background: 'var(--soft)', border: '1px solid var(--line)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{r.name[0]?.toUpperCase()}</span>
              <span style={{ flex: 1, fontWeight: r.uid === d.me ? 800 : 600 }}>{r.name}{r.uid === d.me ? ' (you)' : ''}</span>
              <span className="tiny muted">{r.n} played · {r.exact} exact</span>
              <b style={{ fontFamily: 'var(--display)', fontSize: 20, color: 'var(--blue)', width: 50, textAlign: 'right' }}>{r.pts}</b>
            </div>
          ))}
        </section>
      ))}
      {d && !d.leagues.length && <div className="card"><p className="muted small" style={{ margin: 0 }}>You are not in a league yet.</p></div>}
    </div>
  );
}
