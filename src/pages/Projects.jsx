import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useData } from '../lib/data'
import { fmtDate, money, titleCase, today } from '../lib/format'
import { projectFinance } from '../lib/stats'
import { projectFields, STATUSES } from '../lib/forms'
import { Empty, FormSheet, PageHeader, Progress, StatusBadge } from '../components/ui'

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
      <PageHeader
        title="Projects"
        right={
          <button className="btn primary" onClick={() => setAdding(true)}>
            <Plus /> New project
          </button>
        }
      />
      <input className="search" type="search" placeholder="Search by title, client or who brought it" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search projects" />
      <div className="tabs" role="tablist">
        {['all', ...STATUSES].map((s) => (
          <button key={s} role="tab" aria-selected={filter === s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>
            {titleCase(s)}
            <span className="n">{s === 'all' ? projects.length : projects.filter((p) => p.status === s).length}</span>
          </button>
        ))}
      </div>

      <div>
        {list.length === 0 && <Empty>{projects.length ? 'No project matches. Clear the search or pick another status.' : 'No projects yet. Choose New project to add your first one.'}</Empty>}
        {list.map((p) => {
          const f = projectFinance(p, payments, change_requests)
          const client = cById[p.client_id]
          const who = [client && client.name !== p.title ? client.name : null, p.brought_by ? `Brought by ${p.brought_by}` : null].filter(Boolean).join(', ')
          return (
            <Link key={p.id} to={`/projects/${p.id}`} className="prow">
              <div style={{ minWidth: 0 }}>
                <div className="t">{p.title}</div>
                <div className="sub">
                  {who || 'No client yet'}
                  {p.started_at ? `, started ${fmtDate(p.started_at)}` : ''}
                </div>
              </div>
              <StatusBadge s={p.status} />
              <div className="money">
                <span>{money(f.paid, p.currency)} of {money(f.total, p.currency)}</span>
                <span className={`left ${f.overdue ? 'due' : ''}`}>{f.remaining > 0 ? `${money(f.remaining, p.currency)} left` : 'Paid in full'}</span>
              </div>
              <Progress pct={f.pct} />
            </Link>
          )
        })}
      </div>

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
