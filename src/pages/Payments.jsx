import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { fmtDate, money, relDays, today } from '../lib/format'
import { Card, Empty, PageHeader, StatusBadge } from '../components/ui'

export default function Payments() {
  const { payments, projects, save } = useData()
  const [tab, setTab] = useState('due')
  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const t = today()

  const live = payments.filter((p) => byId[p.project_id] && byId[p.project_id].status !== 'cancelled')
  const due = live
    .filter((p) => p.status === 'pending')
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const paid = live.filter((p) => p.status === 'paid').sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))
  const list = tab === 'due' ? due : paid

  const sumBy = (rows) => {
    const out = {}
    rows.forEach((r) => {
      const c = byId[r.project_id].currency
      out[c] = (out[c] || 0) + Number(r.amount)
    })
    return Object.entries(out)
      .map(([c, v]) => money(v, c))
      .join(' + ') || '—'
  }

  return (
    <>
      <PageHeader title="Money" />
      <div className="grid stats small">
        <div className="stat amber">
          <div className="stat-label">Waiting for</div>
          <div className="stat-value">{sumBy(due)}</div>
          <div className="stat-sub">{due.length} installment(s)</div>
        </div>
        <div className="stat green">
          <div className="stat-label">Collected</div>
          <div className="stat-value">{sumBy(paid)}</div>
          <div className="stat-sub">{paid.length} payment(s)</div>
        </div>
      </div>

      <div className="tabs">
        <button className={tab === 'due' ? 'on' : ''} onClick={() => setTab('due')}>
          To collect
        </button>
        <button className={tab === 'paid' ? 'on' : ''} onClick={() => setTab('paid')}>
          Received
        </button>
      </div>

      <Card className="list">
        {list.length === 0 && <Empty>{tab === 'due' ? 'No pending payments.' : 'No payments received yet.'}</Empty>}
        {list.map((r) => {
          const p = byId[r.project_id]
          const late = r.status === 'pending' && r.due_date && r.due_date < t
          return (
            <div key={r.id} className="row">
              <Link to={`/projects/${p.id}`} className="grow plain">
                <strong>{p.title}</strong>
                <div className="muted small">
                  {r.label} ·{' '}
                  {r.status === 'paid'
                    ? `paid ${fmtDate(r.paid_at)}`
                    : r.due_date
                      ? `due ${fmtDate(r.due_date)} (${relDays(r.due_date)})`
                      : 'no due date'}
                </div>
              </Link>
              <div className="right">
                <strong>{money(r.amount, p.currency)}</strong>
                <div>{late ? <span className="badge red">overdue</span> : <StatusBadge s={r.status} />}</div>
              </div>
              {r.status === 'pending' && (
                <button className="btn small" onClick={() => save('payments', { id: r.id, status: 'paid', paid_at: t })}>
                  Paid
                </button>
              )}
            </div>
          )
        })}
      </Card>
    </>
  )
}
