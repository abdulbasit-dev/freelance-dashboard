import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Wallet } from 'lucide-react'
import { useData } from '../lib/data'
import { fmtDate, money, relDays, today } from '../lib/format'
import { projectFinance, totalsByCurrency } from '../lib/stats'
import { PageHeader, StatusBadge } from '../components/ui'

function sinceLast(last, t) {
  if (!last) return 'No payment received yet'
  const d = Math.max(0, Math.floor((new Date(t) - new Date(last)) / 864e5))
  if (d < 1) return 'Last payment today'
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} since last payment`
  const m = Math.floor(d / 30.44)
  return `${m} month${m === 1 ? '' : 's'} since last payment`
}

export default function Payments() {
  const { payments, projects, change_requests, save } = useData()
  const [tab, setTab] = useState('due')
  const [proj, setProj] = useState('')
  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const t = today()

  const live = payments.filter((p) => byId[p.project_id] && byId[p.project_id].status !== 'cancelled' && (!proj || p.project_id === proj))
  const due = live.filter((p) => p.status === 'pending').sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const paid = live.filter((p) => p.status === 'paid').sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))
  const list = tab === 'due' ? due : paid

  // Balance of a project that has no dated installment yet. It is still money you are owed.
  const open = projects
    .filter((p) => !['cancelled', 'lead'].includes(p.status) && (!proj || p.id === proj))
    .map((p) => ({
      p,
      left: projectFinance(p, payments, change_requests).unscheduled,
      last: payments
        .filter((x) => x.project_id === p.id && x.status === 'paid' && x.paid_at)
        .map((x) => x.paid_at)
        .sort()
        .pop(),
    }))
    .filter((x) => x.left > 0)
  const totals = totalsByCurrency(projects, payments, change_requests)
  const one = proj ? byId[proj] : null
  const stillToReceive = one
    ? money(projectFinance(one, payments, change_requests).remaining, one.currency)
    : Object.entries(totals)
        .filter(([, v]) => v.remaining > 0)
        .map(([c, v]) => money(v.remaining, c))
        .join(' and ') || 'Nothing yet'
  const choices = projects.filter((p) => p.status !== 'cancelled').sort((a, b) => a.title.localeCompare(b.title))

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
      <PageHeader
        title="Money"
        right={
          <select className="filter" value={proj} onChange={(e) => setProj(e.target.value)} aria-label="Filter by project">
            <option value="">All projects</option>
            {choices.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        }
      />
      <div className="figs">
        <div className="fig wait">
          <b>{stillToReceive}</b>
          <span>Still to receive</span>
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
        {list.length === 0 && (tab !== 'due' || open.length === 0) && (
          <div className="blank">
            <span className="blank-icon">{tab === 'due' ? <CheckCircle2 /> : <Wallet />}</span>
            <strong>{tab === 'due' ? 'All paid up' : 'No payments received yet'}</strong>
            <p>
              {tab === 'due'
                ? one
                  ? `Nothing left to collect for ${one.title}.`
                  : 'There is nothing left to collect on any project.'
                : one
                  ? `No payment has been recorded for ${one.title}.`
                  : 'Payments you mark as paid will show up here.'}
            </p>
            <button className="btn small" onClick={() => setTab(tab === 'due' ? 'paid' : 'due')}>
              {tab === 'due' ? 'See received payments' : 'See what to collect'}
            </button>
          </div>
        )}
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
        {tab === 'due' &&
          open.map(({ p, left, last }) => (
            <div key={p.id} className="row">
              <Link to={`/projects/${p.id}`} className="grow">
                <strong>{p.title}</strong>
                <div className="sub">{sinceLast(last, t)}</div>
              </Link>
              <div className="right">
                <div className="amt">{money(left, p.currency)}</div>
              </div>
              <Link to={`/projects/${p.id}`} className="btn small">
                Open
              </Link>
            </div>
          ))}
      </div>
    </>
  )
}
