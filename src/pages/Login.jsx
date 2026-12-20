import { useState } from 'react'
import { signInWithUsername } from '../lib/supabase'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      await signInWithUsername(username.trim(), password)
    } catch (ex) {
      setErr(ex.message)
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <div className="login-art">
        <div className="wordmark">
          Basit
          <small>Your freelance desk</small>
        </div>
        <h1>What you are owed, what is due, and who asked for what.</h1>
      </div>
      <form onSubmit={submit} className="login-form">
        <h2>Sign in</h2>
        <label>
          <span>Username</span>
          <input
            required
            autoFocus
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label>
          <span>Password</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted small">You stay signed in on this device for a year.</p>
      </form>
    </div>
  )
}
