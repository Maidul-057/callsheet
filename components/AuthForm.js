'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/client';

export default function AuthForm({ mode }) {
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api(signup ? '/api/auth/signup' : '/api/auth/login', { method: 'POST', body: f });
      location.href = signup ? '/teams' : '/';
    } catch (er) { setErr(er.message); setBusy(false); }
  }

  return (
    <div className="center-page">
      <form className="card auth-card stack" style={{ gap: 14, padding: 28 }} onSubmit={submit}>
        <div className="row"><span className="brand-mark">C</span><span className="brand-name">CALLSHEET</span></div>
        <div>
          <h1 className="h2" style={{ fontSize: 30 }}>{signup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="muted small" style={{ margin: '6px 0 0' }}>Predict your teams' matches, then compare with experts and friends.</p>
        </div>
        {signup && (
          <label className="field">Name
            <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" required maxLength={40} />
          </label>
        )}
        <label className="field">Email
          <input className="input" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" required />
        </label>
        <label className="field">Password
          <input className="input" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : 1} />
        </label>
        {err && <div className="err">{err}</div>}
        <button className="btn btn-primary btn-big" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
        <p className="small muted" style={{ margin: 0, textAlign: 'center' }}>
          {signup ? <>Already have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
