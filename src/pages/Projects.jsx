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

      {list.length === 0 && <Empty>{projects.length ? 'No project matches. Clear the search or pick another status.' : 'No projects yet. Choose New project to add your first one.'}</Empty>}
      <div className="pgrid">
        {list.map((p) => {
          const f = projectFinance(p, payments, change_requests)
          const client = cById[p.client_id]
          const who = [client && client.name !== p.title ? client.name : null, p.brought_by ? `Brought by ${p.brought_by}` : null].filter(Boolean).join(', ')
          const done = f.remaining <= 0
          return (
            <Link key={p.id} to={`/projects/${p.id}`} className="pcard">
              <div className="pcard-top">
                <div style={{ minWidth: 0 }}>
                  <div className="t">{p.title}</div>
                  <div className="sub">{who || 'No client yet'}</div>
                </div>
                <StatusBadge s={p.status} />
              </div>
              <div className="pcard-money">
                <strong>{money(f.paid, p.currency)}</strong>
                <span>of {money(f.total, p.currency)}</span>
                <em>{Math.round(f.pct)}%</em>
              </div>
              <Progress pct={f.pct} />
              <div className="pcard-foot">
                <span className={done ? 'ok' : f.overdue ? 'due' : 'left'}>{done ? 'Paid in full' : `${money(f.remaining, p.currency)} left`}</span>
                <span>{p.started_at ? `Started ${fmtDate(p.started_at)}` : ''}</span>
              </div>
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
