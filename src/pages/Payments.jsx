import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { fmtDate, money, relDays, today } from '../lib/format'
import { Empty, PageHeader, StatusBadge } from '../components/ui'

export default function Payments() {
  const { payments, projects, save } = useData()
  const [tab, setTab] = useState('due')
  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const t = today()

  const live = payments.filter((p) => byId[p.project_id] && byId[p.project_id].status !== 'cancelled')
  const due = live.filter((p) => p.status === 'pending').sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const paid = live.filter((p) => p.status === 'paid').sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))
  const list = tab === 'due' ? due : paid

  const sumBy = (rows) =>
    Object.entries(
      rows.reduce((o, r) => {
        const c = byId[r.project_id].currency
        o[c] = (o[c] || 0) + Number(r.amount)
        return o
      }, {}),
    )
      .map(([c, v]) => money(v, c))
      .join(' and ') || 'Nothing yet'

  return (
    <>
      <PageHeader title="Money" />
      <div className="figs">
        <div className="fig wait">
          <b>{sumBy(due)}</b>
          <span>Waiting to be paid, {due.length} installment{due.length === 1 ? '' : 's'}</span>
        </div>
        <div className="fig good">
          <b>{sumBy(paid)}</b>
          <span>Collected, {paid.length} payment{paid.length === 1 ? '' : 's'}</span>
        </div>
        <div className={`fig ${due.some((r) => r.due_date && r.due_date < t) ? 'due' : ''}`}>
          <b>{due.filter((r) => r.due_date && r.due_date < t).length}</b>
          <span>Overdue</span>
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'due'} className={tab === 'due' ? 'on' : ''} onClick={() => setTab('due')}>
          To collect
        </button>
        <button role="tab" aria-selected={tab === 'paid'} className={tab === 'paid' ? 'on' : ''} onClick={() => setTab('paid')}>
          Received
        </button>
      </div>

      <div className="rows" style={{ borderTop: 0 }}>
        {list.length === 0 && <Empty>{tab === 'due' ? 'No pending payments.' : 'No payments received yet.'}</Empty>}
        {list.map((r) => {
          const p = byId[r.project_id]
          const late = r.status === 'pending' && r.due_date && r.due_date < t
          return (
            <div key={r.id} className={`row ${late ? 'late' : ''}`}>
              <Link to={`/projects/${p.id}`} className="grow">
                <strong>{p.title}</strong>
                <div className={`sub ${late ? 'due-text' : ''}`}>
                  {r.label},{' '}
                  {r.status === 'paid' ? `paid ${fmtDate(r.paid_at)}` : r.due_date ? `${late ? 'was due' : 'due'} ${fmtDate(r.due_date)} (${relDays(r.due_date)})` : 'no due date'}
                </div>
              </Link>
              <div className="right">
                <div className="amt">{money(r.amount, p.currency)}</div>
                {late ? <span className="pill overdue">overdue</span> : <StatusBadge s={r.status} />}
              </div>
              {r.status === 'pending' && (
                <button className="btn small" onClick={() => save('payments', { id: r.id, status: 'paid', paid_at: t })}>
                  Mark paid
                </button>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
