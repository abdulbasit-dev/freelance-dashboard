import { Link } from 'react-router-dom'
import { ListChecks } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useData } from '../lib/data'
import { useVault } from '../lib/vault'
import { PageHeader, ThemeSwitch } from '../components/ui'

export default function Settings() {
  const d = useData()
  const vault = useVault()

  function exportJson() {
    // Credentials are exported still encrypted.
    const out = {}
    for (const k of ['clients', 'projects', 'payments', 'project_links', 'credentials', 'support_tickets', 'change_requests', 'time_entries', 'project_files']) out[k] = d[k]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }))
    a.download = `freelance-backup-${new Date().toLocaleDateString('sv-SE')}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function exportCsv() {
    const cols = ['title', 'status', 'currency', 'total_price', 'started_at', 'finished_at', 'brought_by']
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    const csv = [cols.join(','), ...d.projects.map((p) => cols.map((c) => esc(p[c])).join(','))].join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'projects.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="rows">
        <Link to="/features" className="row">
          <span className="lead"><ListChecks /></span>
          <div className="grow">
            <strong>Features</strong>
            <div className="sub">What this dashboard does, and ideas for what to add next</div>
          </div>
        </Link>
        <div className="row">
          <div className="grow">
            <strong>Appearance</strong>
            <div className="sub">Light, dark, or follow your device</div>
          </div>
          <ThemeSwitch />
        </div>
        <div className="row">
          <div className="grow">
            <strong>Password vault</strong>
            <div className="sub">{vault.unlocked ? 'Unlocked for this session.' : 'Locked. Open a project’s Access tab to unlock it.'}</div>
          </div>
          {vault.unlocked && (
            <button className="btn small" onClick={vault.lock}>
              Lock now
            </button>
          )}
        </div>
        <div className="row">
          <div className="grow">
            <strong>Backup</strong>
            <div className="sub">Saved passwords stay encrypted in the export</div>
          </div>
          <div className="actions">
            <button className="btn small" onClick={exportJson}>Full backup</button>
            <button className="btn small" onClick={exportCsv}>Projects CSV</button>
          </div>
        </div>
        <div className="row">
          <div className="grow">
            <strong>Signed in as</strong>
            <div className="sub">{d.user.email}</div>
          </div>
          <button className="btn small" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </div>
      <p className="sub" style={{ marginTop: 18 }}>Tip: in your phone’s browser, choose Add to Home Screen to use this like an app.</p>
    </>
  )
}
