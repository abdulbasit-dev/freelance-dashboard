import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { FolderKanban, House, ListChecks, Settings2, Users, Wallet } from 'lucide-react'
import { supabase, sessionExpired } from './lib/supabase'
import { DataProvider, useData } from './lib/data'
import { VaultProvider } from './lib/vault'
import { ThemeSwitch } from './components/ui'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Payments from './pages/Payments'
import Clients from './pages/Clients'
import Features from './pages/Features'
import Settings from './pages/Settings'

const NAV = [
  { to: '/', label: 'Home', Icon: House, end: true },
  { to: '/projects', label: 'Projects', Icon: FolderKanban },
  { to: '/payments', label: 'Money', Icon: Wallet },
  { to: '/clients', label: 'Clients', Icon: Users },
  { to: '/features', label: 'Features', Icon: ListChecks, deskOnly: true },
  { to: '/settings', label: 'More', labelDesk: 'Settings', Icon: Settings2 },
]

function Shell() {
  const { loading, error, reload, user } = useData()
  return (
    <div className="shell">
      <nav className="nav" aria-label="Main">
        <div className="brand wordmark">
          Basit
          <small>Your freelance desk</small>
        </div>
        {NAV.map(({ to, label, labelDesk, Icon, end, deskOnly }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `${isActive ? 'active' : ''} ${deskOnly ? 'desk-only' : ''}`}>
            <Icon aria-hidden="true" />
            <span className="lbl-mob">{label}</span>
            <span className="lbl-desk">{labelDesk || label}</span>
          </NavLink>
        ))}
        <div className="nav-foot">
          <ThemeSwitch />
          <span className="ellipsis">{user.email}</span>
        </div>
      </nav>
      <main className="main">
        {error && (
          <div className="banner bad" role="alert">
            <span>Could not load your data: {error}</span>
            <button className="btn small" onClick={reload}>
              Try again
            </button>
          </div>
        )}
        {loading ? (
          <div className="center muted">Loading your desk…</div>
        ) : (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/features" element={<Features />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session && sessionExpired()) {
        supabase.auth.signOut()
        setSession(null)
      } else setSession(data.session)
    })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="center muted">Loading…</div>
  if (!session) return <Login />

  return (
    <VaultProvider>
      <DataProvider user={session.user}>
        <Shell />
      </DataProvider>
    </VaultProvider>
  )
}
