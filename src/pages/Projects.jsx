import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { money, fmtDate, today } from '../lib/format'
import { projectFinance } from '../lib/stats'
import { projectFields, STATUSES } from '../lib/forms'
import { Card, Empty, FormSheet, PageHeader, Progress, StatusBadge } from '../components/ui'

export default function Projects() {
  const { projects, clients, payments, change_requests, save } = useData()
  const nav = useNavigate()
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)

  const cById = useMemo(() => Object.fromEntries(clients.map((c) => [c.id, c])), [clients])
  const list = projects.filter(
    (p) =>
      (filter === 'all' || p.status === filter) &&
      (!q ||
        [p.title, p.brought_by, cById[p.client_id]?.name, cById[p.client_id]?.company]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase())),
  )

  return (
    <>
      <PageHeader title="Projects" right={<button className="btn primary" onClick={() => setAdding(true)}>+ New</button>} />
      <input className="search" type="search" placeholder="Search title, client, who brought it…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips scroll">
        {['all', ...STATUSES].map((s) => (
          <button key={s} className={`chip ${filter === s ? 'on' : ''}`} onClick={() => setFilter(s)}>
            {s} {s === 'all' ? projects.length : projects.filter((p) => p.status === s).length}
          </button>
        ))}
      </div>

      {list.length === 0 && (
        <Card>
          <Empty>{projects.length ? 'No project matches.' : 'No projects yet. Tap “+ New” to add your first one.'}</Empty>
        </Card>
      )}

      {list.map((p) => {
        const f = projectFinance(p, payments, change_requests)
        const client = cById[p.client_id]
        return (
          <Link key={p.id} to={`/projects/${p.id}`} className="card project-card">
            <div className="between">
              <h3>{p.title}</h3>
              <StatusBadge s={p.status} />
            </div>
            <div className="muted small">
              {client ? client.name : 'No client'}
              {p.brought_by ? ` · via ${p.brought_by}` : ''}
              {p.started_at ? ` · started ${fmtDate(p.started_at)}` : ''}
            </div>
            <Progress pct={f.pct} />
            <div className="between small">
              <span>{money(f.paid, p.currency)} paid</span>
              <span className={f.overdue ? 'red-text' : 'muted'}>{f.remaining > 0 ? `${money(f.remaining, p.currency)} left` : 'fully paid'}</span>
            </div>
          </Link>
        )
      })}

      {adding && (
        <FormSheet
          title="New project"
          fields={projectFields(clients)}
          initial={{ started_at: today() }}
          onClose={() => setAdding(false)}
          onSave={async (row) => {
            const saved = await save('projects', { ...row, client_id: row.client_id || null })
            nav(`/projects/${saved.id}`)
          }}
        />
      )}
    </>
  )
}
