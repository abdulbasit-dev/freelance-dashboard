import { supabase } from '../lib/supabase'
import { useData } from '../lib/data'
import { useVault } from '../lib/vault'
import { Card, PageHeader } from '../components/ui'

export default function Settings() {
  const d = useData()
  const vault = useVault()

  function exportJson() {
    // Credentials are exported still encrypted.
    const out = {}
    for (const k of ['clients', 'projects', 'payments', 'project_links', 'credentials', 'support_tickets', 'change_requests', 'time_entries', 'project_files'])
      out[k] = d[k]
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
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
      <PageHeader title="More" />
      <Card>
        <h3>Account</h3>
        <p className="muted">{d.user.email}</p>
        <button className="btn block" onClick={() => supabase.auth.signOut()}>
          Sign out
        </button>
      </Card>
      <Card>
        <h3>Vault</h3>
        <p className="muted small">{vault.unlocked ? 'Unlocked for this session.' : 'Locked. Open any project’s Access tab to unlock.'}</p>
        {vault.unlocked && (
          <button className="btn block" onClick={vault.lock}>
            Lock now
          </button>
        )}
      </Card>
      <Card>
        <h3>Backup</h3>
        <p className="muted small">Passwords stay encrypted in the export.</p>
        <button className="btn block" onClick={exportJson}>
          Download full backup (JSON)
        </button>
        <button className="btn block" onClick={exportCsv}>
          Export projects (CSV)
        </button>
      </Card>
      <Card>
        <h3>Install on your phone</h3>
        <p className="muted small">Open this site in Safari or Chrome, then “Add to Home Screen” for an app-like icon.</p>
      </Card>
    </>
  )
}
