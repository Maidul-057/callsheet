'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, fmtTime, fmtDate, FINISHED, LIVE, VOID } from '@/lib/client';
import { Logo, Skeleton, ApiNotice, Countdown, MiniFixture, FormDot, useTick } from '@/components/ui';
import { enablePush, pushEnabledHere, pushSupported } from '@/components/push';

const resultOf = (h, a) => (h > a ? 'H' : h < a ? 'A' : 'D');

function isUpset(model, h, a) {
  if (!model) return false;
  const v = { H: model.home, D: model.draw, A: model.away };
  const r = resultOf(h, a);
  const min = Math.min(model.home, model.draw, model.away);
  return v[r] === min && Object.entries(v).filter(([k]) => k !== r).every(([, x]) => x > min);
}

export default function MatchPage() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [form, setForm] = useState({ h: 1, a: 1, conf: 3, note: '' });
  const [editing, setEditing] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [exp, setExp] = useState({ source: '', h: '', a: '', link: '' });
  const [expMsg, setExpMsg] = useState('');
  const [pushOn, setPushOn] = useState(false);
  const [pushMsg, setPushMsg] = useState('');
  useTick(30000);

  const load = useCallback(async () => {
    try {
      const r = await api(`/api/match/${id}`);
      setD(r);
      if (r.mine) {
        setForm({ h: r.mine.h, a: r.mine.a, conf: r.mine.conf, note: r.mine.note || '' });
        setEditing(false);
      }
    } catch (e) {
      setErr(e.data?.error || e.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { pushEnabledHere().then(setPushOn).catch(() => {}); }, []);

  if (err) return <div className="col" style={{ maxWidth: 900, margin: '0 auto' }}><ApiNotice error={err} /><Link href="/" className="btn">Back to today</Link></div>;
  if (!d) return <div className="col" style={{ maxWidth: 1100, margin: '0 auto' }}><Skeleton h={220} /><Skeleton h={320} /></div>;

  const f = d.fixture;
  const now = Date.now() / 1000;
  const live = LIVE.includes(f.status);
  const fin = FINISHED.includes(f.status);
  const voided = VOID.includes(f.status);
  const open = !d.started && now < f.ts && ['NS', 'TBD'].includes(f.status);
  const upset = isUpset(d.model, form.h, form.a);
  const verdict = form.h > form.a ? `${f.home.name} win` : form.h < form.a ? `${f.away.name} win` : 'Draw';
  const set = (k, v) => setForm((s) => ({ ...s, [k]: v }));
  const step = (k, n) => set(k, Math.max(0, Math.min(15, form[k] + n)));

  async function save() {
    setSaving(true); setMsg('');
    try {
      await api('/api/predict', { method: 'POST', body: { fixtureId: f.id, ...form } });
      await load();
      setEditing(false);
    } catch (e) { setMsg(e.message); }
    setSaving(false);
  }

  async function addExpert(e) {
    e.preventDefault(); setExpMsg('');
    try {
      await api('/api/experts', { method: 'POST', body: { fixtureId: f.id, source: exp.source, h: Number(exp.h), a: Number(exp.a), link: exp.link } });
      setExp({ source: '', h: '', a: '', link: '' });
      await load();
    } catch (er) { setExpMsg(er.message); }
  }

  async function removeExpert(eid) {
    await api(`/api/experts?id=${eid}`, { method: 'DELETE' }).catch(() => {});
    load();
  }

  async function toggleAlert(kind) {
    const next = !d.alert[kind];
    setD((x) => ({ ...x, alert: { ...x.alert, [kind]: next } }));
    await api('/api/alerts', { method: 'POST', body: { fixtureId: f.id, [kind]: next } }).catch(() => {});
    if (next && !pushOn) turnOnPush();
  }

  async function turnOnPush() {
    setPushMsg('');
    try { await enablePush(); setPushOn(true); setPushMsg('Notifications are on for this device.'); }
    catch (e) { setPushMsg(e.message); }
  }

  const h2hCount = d.h2h.reduce((acc, m) => {
    if (!FINISHED.includes(m.status)) return acc;
    const homeIsHome = m.home.id === f.home.id;
    const hg = homeIsHome ? m.goals.home : m.goals.away;
    const ag = homeIsHome ? m.goals.away : m.goals.home;
    if (hg > ag) acc.h++; else if (hg < ag) acc.a++; else acc.d++;
    return acc;
  }, { h: 0, d: 0, a: 0 });
  const h2hTotal = h2hCount.h + h2hCount.d + h2hCount.a;
  const injHome = d.injuries.filter((i) => i.teamId === f.home.id);
  const injAway = d.injuries.filter((i) => i.teamId === f.away.id);
  const mName = (side) => (side === 'H' ? f.home.name : side === 'A' ? f.away.name : 'Draw');

  return (
    <div className="col" style={{ maxWidth: 1180, margin: '0 auto' }}>
      <Link href="/" className="small" style={{ fontWeight: 700 }}>‹ Today</Link>

      <article className="panel">
        <div className="hero">
          <div className="between" style={{ flexWrap: 'wrap', marginBottom: 16 }}>
            <span className="row tiny muted" style={{ fontWeight: 700 }}>
              <Logo src={f.league.logo} size={20} alt="" />
              {f.league.name}{f.league.round ? ` · ${f.league.round}` : ''}
            </span>
            <span className="tiny muted" style={{ fontWeight: 700 }}>
              {fmtDate(f.ts, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtTime(f.ts)}{f.venue ? ` · ${f.venue}` : ''}
            </span>
          </div>
          <div className="hero-teams">
            <Link href={`/team/${f.home.id}`} className="hero-team">
              <Logo src={f.home.logo} className="logo-lg" size={64} alt="" />
              <span className="hero-name">{f.home.name}</span>
              <span className="tiny" style={{ fontWeight: 700 }}>Last 5 ›</span>
            </Link>
            <div className="stack" style={{ alignItems: 'center' }}>
              <div className="hero-score">{(live || fin) && f.goals.home != null ? `${f.goals.home} – ${f.goals.away}` : 'VS'}</div>
              {live && <span className="pill pill-live">LIVE {f.elapsed ? `${f.elapsed}'` : ''}</span>}
              {fin && <span className="pill pill-dark">Full time</span>}
              {voided && <span className="pill pill-soft">{f.statusLong}</span>}
              {open && <span className="pill pill-dark"><Countdown ts={f.ts} /></span>}
            </div>
            <Link href={`/team/${f.away.id}`} className="hero-team">
              <Logo src={f.away.logo} className="logo-lg" size={64} alt="" />
              <span className="hero-name">{f.away.name}</span>
              <span className="tiny" style={{ fontWeight: 700 }}>Last 5 ›</span>
            </Link>
          </div>
        </div>

        <div className="split">
          <section className="stack" style={{ gap: 14 }}>
            <div className="between">
              <h2 className="h2">Make your prediction</h2>
              {upset && (editing || d.mine?.upset) && <span className="pill pill-live">UPSET PICK · 2x</span>}
            </div>

            {open && editing ? (
              <>
                <div className="row" style={{ justifyContent: 'center', gap: 18, flexWrap: 'wrap' }}>
                  <div className="stack" style={{ alignItems: 'center', gap: 6 }}>
                    <span className="tiny muted" style={{ fontWeight: 800 }}>{f.home.name}</span>
                    <div className="stepper">
                      <button aria-label="Home goal minus" onClick={() => step('h', -1)}>−</button>
                      <b>{form.h}</b>
                      <button aria-label="Home goal plus" className="plus" onClick={() => step('h', 1)}>+</button>
                    </div>
                  </div>
                  <div className="stack" style={{ alignItems: 'center', gap: 6 }}>
                    <span className="tiny muted" style={{ fontWeight: 800 }}>{f.away.name}</span>
                    <div className="stepper">
                      <button aria-label="Away goal minus" onClick={() => step('a', -1)}>−</button>
                      <b>{form.a}</b>
                      <button aria-label="Away goal plus" className="plus away" onClick={() => step('a', 1)}>+</button>
                    </div>
                  </div>
                </div>
                <div className="small muted" style={{ textAlign: 'center' }}>Your call: <b style={{ color: 'var(--ink)' }}>{verdict}</b></div>
                <div className="row">
                  <span className="small" style={{ fontWeight: 700, width: 88 }}>Confidence</span>
                  <div className="confs">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} aria-label={`Confidence ${n}`} aria-pressed={n <= form.conf} className={n <= form.conf ? 'on' : ''} onClick={() => set('conf', n)}>{n}</button>
                    ))}
                  </div>
                </div>
                <label className="field">
                  Why this call?
                  <textarea className="input" rows={2} maxLength={280} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="One line on your reasoning. You will see it again after full time." />
                </label>
                {msg && <div className="err">{msg}</div>}
                <button className="btn btn-primary btn-big" onClick={save} disabled={saving}>{saving ? 'Saving…' : d.mine ? 'UPDATE MY CALL' : 'LOCK MY CALL'}</button>
              </>
            ) : d.mine ? (
              <div className="locked between">
                <div className="stack" style={{ gap: 4 }}>
                  <span className="tiny" style={{ fontWeight: 800, letterSpacing: '0.1em', opacity: 0.85 }}>{d.mine.settled ? (d.mine.void ? 'VOID' : 'RESULT') : 'LOCKED'}</span>
                  <span style={{ fontFamily: 'var(--display)', fontWeight: 900, fontSize: 30, lineHeight: 1 }}>{d.mine.h} : {d.mine.a}</span>
                  <span className="small" style={{ opacity: 0.85 }}>
                    {d.mine.h > d.mine.a ? `${f.home.name} win` : d.mine.h < d.mine.a ? `${f.away.name} win` : 'Draw'} · confidence {d.mine.conf}/5{d.mine.upset ? ' · upset pick' : ''}
                  </span>
                  {d.mine.settled && !d.mine.void && <span style={{ fontWeight: 800 }}>+{d.mine.pts} points{d.mine.exact ? ' · exact score' : d.mine.correct ? ' · right result' : ''}</span>}
                  {d.mine.note && <span className="small" style={{ opacity: 0.9 }}>“{d.mine.note}”</span>}
                </div>
                {open && <button className="btn btn-sm" style={{ background: 'transparent', color: 'inherit', borderColor: 'currentColor' }} onClick={() => setEditing(true)}>Edit</button>}
              </div>
            ) : (
              <div className="notice">This match has started, so predictions are closed. You did not make a call.</div>
            )}

            <div className="wrap-row">
              <button className={`btn btn-sm toggle${d.alert.lineup ? ' on' : ''}`} aria-pressed={d.alert.lineup} onClick={() => toggleAlert('lineup')}>Line-up alert {d.alert.lineup ? 'on' : 'off'}</button>
              <button className={`btn btn-sm toggle${d.alert.remind ? ' on' : ''}`} aria-pressed={d.alert.remind} onClick={() => toggleAlert('remind')}>1h reminder {d.alert.remind ? 'on' : 'off'}</button>
              {!pushOn && pushSupported() && <button className="btn btn-sm btn-ghost" onClick={turnOnPush}>Turn on notifications</button>}
            </div>
            {pushMsg && <div className="tiny muted">{pushMsg}</div>}
          </section>

          <section className="stack" style={{ gap: 12, background: 'var(--soft)' }}>
            <div className="between"><h2 className="h2" style={{ fontSize: 20 }}>Expert calls</h2><span className="tiny muted">{d.expertCount + (d.model ? 1 : 0)} sources</span></div>
            {!d.reveal ? (
              <div className="hidden-box">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
                <b>Hidden until you lock your call</b>
                <span className="small muted" style={{ maxWidth: 260 }}>So your prediction stays your own. {d.expertCount + (d.model ? 1 : 0)} sources are waiting.</span>
              </div>
            ) : (
              <>
                {d.experts.map((x) => {
                  const same = x.h === d.mine?.h && x.a === d.mine?.a;
                  const sameRes = d.mine && resultOf(x.h, x.a) === resultOf(d.mine.h, d.mine.a);
                  return (
                    <div key={x.id} className="exp-row">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 800 }}>{x.link ? <a href={x.link} target="_blank" rel="noopener noreferrer">{x.source}</a> : x.source}</div>
                        <div className="tiny" style={{ fontWeight: 600, color: !d.mine ? 'var(--muted)' : same ? 'var(--green)' : sameRes ? 'var(--blue)' : 'var(--orange)' }}>
                          {!d.mine ? `Added by ${x.addedByName}` : same ? 'Exact same as you' : sameRes ? 'Same result, different score' : 'Opposite to your call'}
                          {x.settled ? ` · +${x.pts}` : ''}
                        </div>
                      </div>
                      <div className="row">
                        <b style={{ fontFamily: 'var(--display)', fontSize: 22 }}>{x.h}–{x.a}</b>
                        {x.mineAdded && !x.settled && <button className="btn btn-sm btn-ghost" aria-label={`Remove ${x.source}`} onClick={() => removeExpert(x.id)}>✕</button>}
                      </div>
                    </div>
                  );
                })}
                {d.model ? (
                  <div className="exp-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                    <div className="between"><b>Data model</b><span className="tiny muted">API-Football</span></div>
                    <div className="bar"><div style={{ width: `${d.model.home}%`, background: 'var(--blue)' }} /><div style={{ width: `${d.model.draw}%`, background: 'var(--mid)' }} /><div style={{ width: `${d.model.away}%`, background: 'var(--orange)' }} /></div>
                    <div className="between tiny muted"><span>{f.home.name} {d.model.home}%</span><span>Draw {d.model.draw}%</span><span>{f.away.name} {d.model.away}%</span></div>
                    {d.model.advice && <div className="tiny muted">Advice: {d.model.advice}</div>}
                  </div>
                ) : <div className="tiny muted">No data model numbers for this match.</div>}
                {d.experts.length === 0 && <div className="small muted">No expert calls yet. Add one below from a preview you read.</div>}
                {open && d.mine && (
                  <form onSubmit={addExpert} className="stack" style={{ gap: 8, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                    <b className="small">Add an expert call</b>
                    <div className="row" style={{ flexWrap: 'wrap' }}>
                      <input className="input" style={{ flex: '2 1 160px' }} placeholder="Source, e.g. Sports Mole" value={exp.source} onChange={(e) => setExp({ ...exp, source: e.target.value })} aria-label="Source name" required />
                      <input className="input" style={{ width: 64 }} inputMode="numeric" placeholder="H" value={exp.h} onChange={(e) => setExp({ ...exp, h: e.target.value.replace(/\D/g, '').slice(0, 2) })} aria-label="Home goals" required />
                      <input className="input" style={{ width: 64 }} inputMode="numeric" placeholder="A" value={exp.a} onChange={(e) => setExp({ ...exp, a: e.target.value.replace(/\D/g, '').slice(0, 2) })} aria-label="Away goals" required />
                    </div>
                    <input className="input" placeholder="Link to the preview (optional)" value={exp.link} onChange={(e) => setExp({ ...exp, link: e.target.value })} aria-label="Link" />
                    {expMsg && <div className="err">{expMsg}</div>}
                    <button className="btn btn-blue">Add call</button>
                  </form>
                )}
              </>
            )}
          </section>
        </div>

        {(d.events.length > 0 || d.statistics.length > 0) && (
          <div className="split">
            <section>
              <div className="sec-title">Goals and red cards</div>
              {d.events.length ? d.events.map((e, i) => (
                <div key={i} className="row small" style={{ padding: '5px 0', justifyContent: e.teamId === f.home.id ? 'flex-start' : 'flex-end' }}>
                  <b style={{ width: 40 }}>{e.minute}'{e.extra ? `+${e.extra}` : ''}</b>
                  <span>{e.type === 'Goal' ? (e.detail === 'Own Goal' ? 'Own goal' : e.detail === 'Penalty' ? 'Penalty' : 'Goal') : 'Red card'} · {e.player}</span>
                </div>
              )) : <span className="small muted">None yet.</span>}
            </section>
            <section>
              <div className="sec-title">Match stats</div>
              {d.statistics.map((s) => (
                <div key={s.name} className="between small" style={{ padding: '5px 0' }}>
                  <b>{s.home ?? '–'}</b><span className="muted">{s.name}</span><b>{s.away ?? '–'}</b>
                </div>
              ))}
            </section>
          </div>
        )}

        <div className="split">
          <section>
            <div className="sec-title">Head-to-head (last {d.h2h.length})</div>
            {h2hTotal > 0 ? (
              <>
                <div className="bar"><div style={{ width: `${(h2hCount.h / h2hTotal) * 100}%`, background: 'var(--blue)' }} /><div style={{ width: `${(h2hCount.d / h2hTotal) * 100}%`, background: 'var(--mid)' }} /><div style={{ width: `${(h2hCount.a / h2hTotal) * 100}%`, background: 'var(--orange)' }} /></div>
                <div className="between tiny muted" style={{ margin: '6px 0 8px' }}><span>{f.home.name} {h2hCount.h}</span><span>Draws {h2hCount.d}</span><span>{f.away.name} {h2hCount.a}</span></div>
                {d.h2h.slice(0, 5).map((m) => (
                  <Link key={m.id} href={`/match/${m.id}`} className="list-row small">
                    <span className="muted" style={{ width: 84 }}>{fmtDate(m.ts, { day: 'numeric', month: 'short', year: '2-digit' })}</span>
                    <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.home.name} – {m.away.name}</span>
                    <b>{m.goals.home ?? '–'}–{m.goals.away ?? '–'}</b>
                  </Link>
                ))}
              </>
            ) : <span className="small muted">No past meetings found.</span>}
          </section>
          <section>
            <div className="sec-title">Team news (injuries and bans)</div>
            {[[f.home, injHome], [f.away, injAway]].map(([t, list]) => (
              <div key={t.id} style={{ marginBottom: 10 }}>
                <div className="row small" style={{ fontWeight: 800, marginBottom: 4 }}><Logo src={t.logo} size={18} alt="" />{t.name}</div>
                {list.length ? list.map((i, k) => (
                  <div key={k} className="small" style={{ padding: '2px 0' }}>
                    <span style={{ fontWeight: 600 }}>{i.player}</span> <span className="muted">· {i.type === 'Missing Fixture' ? 'out' : 'doubt'} ({i.reason})</span>
                  </div>
                )) : <div className="small muted">No reported absences.</div>}
              </div>
            ))}
          </section>
        </div>

        <div className="split">
          {[[f.home, d.lastHome], [f.away, d.lastAway]].map(([t, list]) => (
            <section key={t.id}>
              <div className="between" style={{ marginBottom: 6 }}>
                <div className="sec-title" style={{ margin: 0 }}>{t.name}: last 5</div>
                <div className="row" style={{ gap: 4 }}>
                  {list.map((m) => {
                    const mine = m.home.id === t.id ? m.goals.home : m.goals.away;
                    const th = m.home.id === t.id ? m.goals.away : m.goals.home;
                    return <FormDot key={m.id} r={FINISHED.includes(m.status) ? (mine > th ? 'W' : mine < th ? 'L' : 'D') : null} />;
                  })}
                </div>
              </div>
              {list.map((m) => <MiniFixture key={m.id} f={m} teamId={t.id} />)}
              <Link href={`/team/${t.id}`} className="tiny" style={{ fontWeight: 700 }}>Full details ›</Link>
            </section>
          ))}
        </div>

        {d.lineups.length === 2 && (
          <div className="split">
            {d.lineups.map((l) => {
              const t = l.teamId === f.home.id ? f.home : f.away;
              return (
                <section key={l.teamId}>
                  <div className="sec-title">{t.name} XI · {l.formation}</div>
                  {l.xi.map((p) => <div key={p.name} className="small" style={{ padding: '2px 0' }}><b style={{ display: 'inline-block', width: 28 }}>{p.number}</b>{p.name} <span className="muted">{p.pos}</span></div>)}
                  {l.coach && <div className="tiny muted" style={{ marginTop: 6 }}>Coach: {l.coach}</div>}
                </section>
              );
            })}
          </div>
        )}
      </article>
    </div>
  );
}
