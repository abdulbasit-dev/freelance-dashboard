import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { supabase, sessionExpired } from './lib/supabase'
import { DataProvider, useData } from './lib/data'
import { VaultProvider } from './lib/vault'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import ProjectDetail from './pages/ProjectDetail'
import Payments from './pages/Payments'
import Clients from './pages/Clients'
import Settings from './pages/Settings'

const NAV = [
  { to: '/', label: 'Home', icon: '▦', end: true },
  { to: '/projects', label: 'Projects', icon: '▤' },
  { to: '/payments', label: 'Money', icon: '＄' },
  { to: '/clients', label: 'Clients', icon: '☺' },
  { to: '/settings', label: 'More', icon: '⋯' },
]

function Shell() {
  const { loading, error, reload } = useData()
  return (
    <div className="shell">
      <nav className="nav" aria-label="Main">
        <div className="brand">basit<span>.dash</span></div>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <i aria-hidden="true">{n.icon}</i>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
      <main className="main">
        {error && (
          <div className="banner">
            Could not load data: {error} <button className="btn" onClick={reload}>Retry</button>
          </div>
        )}
        {loading ? (
          <div className="center muted">Loading…</div>
        ) : (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/clients" element={<Clients />} />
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
