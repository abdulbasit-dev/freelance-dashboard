import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { daysFromToday, fmtDate, lastMonths, money, relDays, today } from '../lib/format'
import { incomeByMonth, totalsByCurrency, hoursForProject, projectFinance } from '../lib/stats'
import { BarChart, Card, Empty, PageHeader, Stat, StatusBadge } from '../components/ui'

export default function Dashboard() {
  const { projects, payments, change_requests, support_tickets, time_entries, clients } = useData()

  const totals = useMemo(() => totalsByCurrency(projects, payments, change_requests), [projects, payments, change_requests])
  const currencies = Object.keys(totals)
  const [cur, setCur] = useState('')
  const c = cur && totals[cur] ? cur : currencies.includes('USD') ? 'USD' : currencies[0] || 'USD'
  const t = totals[c] || { contracted: 0, paid: 0, remaining: 0, overdue: 0, month: 0 }

  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const months = useMemo(() => incomeByMonth(projects, payments, c, lastMonths(6)), [projects, payments, c])

  const counts = useMemo(() => {
    const n = (s) => projects.filter((p) => p.status === s).length
    return {
      total: projects.length,
      active: n('active') + n('review'),
      done: n('delivered') + n('support'),
      lead: n('lead'),
    }
  }, [projects])

  const pending = payments
    .filter((p) => p.status === 'pending' && byId[p.project_id] && byId[p.project_id].status !== 'cancelled')
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const overdue = pending.filter((p) => p.due_date && p.due_date < today())
  const upcoming = pending.filter((p) => !(p.due_date && p.due_date < today())).slice(0, 5)

  const deadlines = projects
    .filter((p) => ['active', 'review'].includes(p.status) && p.due_date)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
    .slice(0, 4)

  const supportEnding = projects.filter((p) => p.support_until && daysFromToday(p.support_until) >= 0 && daysFromToday(p.support_until) <= 14)
  const openTickets = support_tickets.filter((x) => x.status !== 'resolved')
  const openChanges = change_requests.filter((x) => ['requested', 'approved', 'in_progress'].includes(x.status))

  const totalHours = time_entries.reduce((s, e) => s + e.minutes, 0) / 60
  const rate = totalHours > 0 ? t.paid / totalHours : 0

  const pName = (id) => byId[id]?.title || 'Project'
  const fmtShort = (v, short) =>
    short ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : money(v, c)

  return (
    <>
      <PageHeader
        title="Overview"
        right={
          currencies.length > 1 && (
            <div className="chips">
              {currencies.map((x) => (
                <button key={x} className={`chip ${x === c ? 'on' : ''}`} onClick={() => setCur(x)}>
                  {x}
                </button>
              ))}
            </div>
          )
        }
      />

      {projects.length === 0 && (
        <Card>
          <Empty>
            No projects yet. <Link to="/projects">Add your first project</Link> and the numbers will appear here.
          </Empty>
        </Card>
      )}

      <div className="grid stats">
        <Stat label="Received" value={money(t.paid, c)} tone="green" sub={`of ${money(t.contracted, c)} contracted`} />
        <Stat label="Still to receive" value={money(t.remaining, c)} tone="amber" />
        <Stat label="Overdue" value={money(t.overdue, c)} tone={t.overdue > 0 ? 'red' : ''} sub={overdue.length ? `${overdue.length} payment(s)` : 'all on time'} />
        <Stat label="This month" value={money(t.month, c)} tone="blue" />
      </div>

      <div className="grid stats small">
        <Stat label="Projects" value={counts.total} sub={`${clients.length} clients`} />
        <Stat label="In progress" value={counts.active} />
        <Stat label="Delivered" value={counts.done} />
        <Stat label="Avg. earned / hour" value={rate ? money(rate, c) : '—'} sub={totalHours ? `${totalHours.toFixed(0)}h tracked` : 'track time to see it'} />
      </div>

      <Card>
        <h3>Income, last 6 months ({c})</h3>
        <BarChart data={months} format={fmtShort} />
      </Card>

      {overdue.length > 0 && (
        <Card className="alert">
          <h3>Overdue payments</h3>
          {overdue.map((p) => (
            <Link key={p.id} to={`/projects/${p.project_id}`} className="row">
              <div>
                <strong>{pName(p.project_id)}</strong>
                <div className="muted small">{p.label} · due {fmtDate(p.due_date)} ({relDays(p.due_date)})</div>
              </div>
              <strong className="red-text">{money(p.amount, byId[p.project_id]?.currency)}</strong>
            </Link>
          ))}
        </Card>
      )}

      <Card>
        <h3>Next payments to collect</h3>
        {upcoming.length === 0 && <Empty>Nothing scheduled. Add installments inside a project.</Empty>}
        {upcoming.map((p) => (
          <Link key={p.id} to={`/projects/${p.project_id}`} className="row">
            <div>
              <strong>{pName(p.project_id)}</strong>
              <div className="muted small">{p.label} · {p.due_date ? `${fmtDate(p.due_date)} (${relDays(p.due_date)})` : 'no date'}</div>
            </div>
            <strong>{money(p.amount, byId[p.project_id]?.currency)}</strong>
          </Link>
        ))}
      </Card>

      <Card>
        <h3>Upcoming deadlines</h3>
        {deadlines.length === 0 && <Empty>No active deadlines.</Empty>}
        {deadlines.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="row">
            <div>
              <strong>{p.title}</strong>
              <div className="muted small">{fmtDate(p.due_at)} ({relDays(p.due_at)})</div>
            </div>
            <StatusBadge s={p.status} />
          </Link>
        ))}
      </Card>

      <Card>
        <h3>Needs attention</h3>
        {openTickets.length + openChanges.length + supportEnding.length === 0 && <Empty>Inbox zero. Nice.</Empty>}
        {openTickets.map((x) => (
          <Link key={x.id} to={`/projects/${x.project_id}`} className="row">
            <div>
              <strong>{x.title}</strong>
              <div className="muted small">Support · {pName(x.project_id)}</div>
            </div>
            <StatusBadge s={x.status} />
          </Link>
        ))}
        {openChanges.map((x) => (
          <Link key={x.id} to={`/projects/${x.project_id}`} className="row">
            <div>
              <strong>{x.title}</strong>
              <div className="muted small">Change request · {pName(x.project_id)}</div>
            </div>
            <StatusBadge s={x.status} />
          </Link>
        ))}
        {supportEnding.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="row">
            <div>
              <strong>{p.title}</strong>
              <div className="muted small">Free support ends {relDays(p.support_until)} — offer a maintenance plan?</div>
            </div>
          </Link>
        ))}
      </Card>

      <Card>
        <h3>Most valuable projects</h3>
        {[...projects]
          .filter((p) => p.currency === c)
          .sort((a, b) => b.total_price - a.total_price)
          .slice(0, 3)
          .map((p) => {
            const h = hoursForProject(p.id, time_entries)
            const f = projectFinance(p, payments, change_requests)
            return (
              <Link key={p.id} to={`/projects/${p.id}`} className="row">
                <div>
                  <strong>{p.title}</strong>
                  <div className="muted small">{h ? `${h.toFixed(1)}h · ${money(f.paid / h, c)}/h` : 'no time tracked'}</div>
                </div>
                <strong>{money(p.total_price, c)}</strong>
              </Link>
            )
          })}
      </Card>
    </>
  )
}
