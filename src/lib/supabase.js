import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !key) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

// Session is kept in localStorage and refreshed automatically (refresh tokens do not expire on their own).
export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})

// Sign in with username + password through the `login` edge function.
export async function signInWithUsername(username, password) {
  const { data, error } = await supabase.functions.invoke('login', { body: { username, password } })
  if (error || !data?.access_token) {
    throw new Error('Invalid username or password')
  }
  const { error: sErr } = await supabase.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
  })
  if (sErr) throw new Error('Could not start the session. Try again.')
  try {
    localStorage.setItem(LOGIN_AT, String(Date.now()))
  } catch {
    /* storage unavailable */
  }
}

const LOGIN_AT = 'dash_login_at'
export const SESSION_DAYS = 365

// Returns true if the saved login is older than a year (the user must sign in again).
export function sessionExpired() {
  try {
    const t = Number(localStorage.getItem(LOGIN_AT))
    return t > 0 && Date.now() - t > SESSION_DAYS * 86400000
  } catch {
    return false
  }
}
