import { useState } from 'react';

export default function AuthForm({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (mode === 'register' && fullName.trim().length < 3) {
      setError('Full name must be at least 3 characters.');
      return;
    }
    if (!/^[0-9]{6}$/.test(rollNumber.trim())) {
      setError('Roll number must be exactly 6 digits (e.g. 100001).');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await onLogin({ rollNumber: rollNumber.trim(), password });
      } else {
        await onRegister({
          fullName: fullName.trim(),
          rollNumber: rollNumber.trim(),
          password,
        });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(roll) {
    setMode('login');
    setRollNumber(roll);
    setPassword('Demo@1234');
    setError('');
  }

  return (
    <div className="ep-auth-wrap">
      <section className="ep-login-card" aria-labelledby="auth-heading">
        <div style={{ marginBottom: 20 }}>
          <span
            style={{
              display: 'inline-block',
              fontSize: 10.5,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: 0.6,
              color: '#1e40af',
              background: '#dbeafe',
              padding: '4px 10px',
              borderRadius: 999,
              marginBottom: 10,
            }}
          >
            FBISE OMR Portal
          </span>
          <h2 id="auth-heading" style={{ fontSize: 22, color: '#0f172a', marginBottom: 4 }}>
            {mode === 'login' ? 'Welcome back' : 'Create Student Account'}
          </h2>
          <p style={{ fontSize: 13, color: '#64748b' }}>
            {mode === 'login'
              ? 'Sign in with your 6-digit roll number to start practising Section-A MCQs.'
              : 'Register with a 6-digit roll number to track your exam history.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'register' && (
            <div className="omr-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="e.g., Ahmad Riasat"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="omr-field">
            <label htmlFor="auth-roll">Roll Number (6 Digits)</label>
            <input
              id="auth-roll"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g., 100001"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              required
            />
          </div>

          <div className="omr-field">
            <label htmlFor="auth-pass">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="auth-pass"
                type={showPass ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ paddingRight: 58 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  fontSize: 11.5,
                  fontWeight: 700,
                  color: '#475569',
                  cursor: 'pointer',
                }}
              >
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              style={{
                background: '#fef2f2',
                color: '#dc2626',
                border: '1px solid #fecaca',
                borderLeft: '3.5px solid #dc2626',
                padding: '9px 12px',
                borderRadius: 6,
                fontSize: 12.5,
                fontWeight: 600,
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="ep-btn-primary" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 14, fontSize: 12.5, color: '#64748b' }}>
          {mode === 'login' ? (
            <>
              New student?{' '}
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                style={{ background: 'none', border: 'none', color: '#1d4ed8', fontWeight: 700, cursor: 'pointer' }}
              >
                Register here
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                style={{ background: 'none', border: 'none', color: '#1d4ed8', fontWeight: 700, cursor: 'pointer' }}
              >
                Sign in
              </button>
            </>
          )}
        </div>

        <div
          style={{
            marginTop: 18,
            padding: '10px 12px',
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: 11.5, color: '#334155' }}>
            <strong style={{ display: 'block', color: '#64748b', fontSize: 10 }}>
              Quick Demo Fill (Demo@1234)
            </strong>
            Student: <code>100001</code> · Admin: <code>000000</code>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button type="button" className="ep-btn-ghost" style={{ padding: '5px 9px', fontSize: 11 }} onClick={() => fillDemo('100001')}>
              Student
            </button>
            <button type="button" className="ep-btn-ghost" style={{ padding: '5px 9px', fontSize: 11 }} onClick={() => fillDemo('000000')}>
              Admin
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}