import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, GitPullRequestArrow, LifeBuoy } from 'lucide-react'
import { useData } from '../lib/data'
import { daysFromToday, fmtDate, lastMonths, money, money0, relDays, today } from '../lib/format'
import { incomeByMonth, totalsByCurrency, projectFinance } from '../lib/stats'
import { BarChart, Empty, Segmented, StatusBadge } from '../components/ui'

export default function Dashboard() {
  const { projects, payments, change_requests, support_tickets, time_entries } = useData()

  const totals = useMemo(() => totalsByCurrency(projects, payments, change_requests), [projects, payments, change_requests])
  const currencies = Object.keys(totals)
  const [cur, setCur] = useState('')
  const c = cur && totals[cur] ? cur : currencies.includes('USD') ? 'USD' : currencies[0] || 'USD'
  const t = totals[c] || { contracted: 0, paid: 0, remaining: 0, overdue: 0, month: 0 }

  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const months = useMemo(() => incomeByMonth(projects, payments, c, lastMonths(6)), [projects, payments, c])

  // Breakdown of the money still to collect, for the ledger bar.
  const seg = useMemo(() => {
    const out = { paid: 0, overdue: 0, soon: 0, open: 0, total: 0, count: 0 }
    for (const p of projects) {
      if (p.currency !== c || ['cancelled', 'lead'].includes(p.status)) continue
      const f = projectFinance(p, payments, change_requests)
      out.paid += f.paid
      out.overdue += f.overdue
      out.soon += Math.max(f.pending - f.overdue, 0)
      out.open += f.unscheduled + f.extraUnpaid
      out.total += f.total
      if (f.remaining > 0) out.count += 1
    }
    return out
  }, [projects, payments, change_requests, c])
  const barTotal = seg.paid + seg.overdue + seg.soon + seg.open || 1

  const pending = payments
    .filter((p) => p.status === 'pending' && byId[p.project_id] && !['cancelled', 'lead'].includes(byId[p.project_id].status))
    .sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))
  const collect = pending.slice(0, 6)

  const deadlines = projects
    .filter((p) => ['active', 'review'].includes(p.status) && p.due_at)
    .sort((a, b) => a.due_at.localeCompare(b.due_at))
    .slice(0, 4)

  const supportEnding = projects.filter((p) => p.support_until && daysFromToday(p.support_until) >= 0 && daysFromToday(p.support_until) <= 14)
  const openTickets = support_tickets.filter((x) => x.status !== 'resolved')
  const openChanges = change_requests.filter((x) => ['requested', 'approved', 'in_progress'].includes(x.status))
  const attentionCount = openTickets.length + openChanges.length + supportEnding.length

  const totalHours = time_entries.reduce((s, e) => s + e.minutes, 0) / 60
  const rate = totalHours > 0 ? t.paid / totalHours : 0
  const pName = (id) => byId[id]?.title || 'Project'
  const compact = (v, short) => (short ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(v) : money(v, c))
  const dateStr = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="dash">
      <div className="dash-main">
        <div className="home-head">
          <span className="muted">{dateStr}</span>
          {currencies.length > 1 && (
            <Segmented value={c} onChange={setCur} options={currencies.map((x) => ({ value: x, label: x, text: x }))} />
          )}
        </div>

        <section className="hero" aria-label="Money owed to you">
          <p className="hero-label">Still owed to you</p>
          <div className="hero-num">{money0(t.remaining, c)}</div>
          {projects.length === 0 ? (
            <p className="hero-sub">
              Nothing tracked yet. <Link to="/projects" className="textlink">Add your first project</Link> and this page fills in.
            </p>
          ) : (
            <p className="hero-sub">
              {money0(seg.paid, c)} received of {money0(seg.total, c)} contracted, across {seg.count} project{seg.count === 1 ? '' : 's'} still open.
            </p>
          )}
          <div className="lbar" role="img" aria-label="Received, overdue, due soon and not yet scheduled">
            <i style={{ flex: seg.paid / barTotal, background: 'var(--paid)' }} hidden={!seg.paid} />
            <i style={{ flex: seg.overdue / barTotal, background: 'var(--due)' }} hidden={!seg.overdue} />
            <i style={{ flex: seg.soon / barTotal, background: 'var(--brass)' }} hidden={!seg.soon} />
            <i style={{ flex: seg.open / barTotal, background: 'color-mix(in srgb, var(--text) 22%, transparent)' }} hidden={!seg.open} />
          </div>
          <ul className="legend">
            <li style={{ '--c': 'var(--paid)' }}>Received <b>{money0(seg.paid, c)}</b></li>
            <li style={{ '--c': 'var(--due)' }}>Overdue <b>{money0(seg.overdue, c)}</b></li>
            <li style={{ '--c': 'var(--brass)' }}>Due soon <b>{money0(seg.soon, c)}</b></li>
            <li style={{ '--c': 'color-mix(in srgb, var(--text) 30%, transparent)' }}>Not scheduled <b>{money0(seg.open, c)}</b></li>
          </ul>
        </section>

        <div className="figs">
          <div className="fig good">
            <b>{money0(t.month, c)}</b>
            <span>Received this month</span>
          </div>
          <div className={`fig ${t.overdue ? 'due' : ''}`}>
            <b>{money0(t.overdue, c)}</b>
            <span>{t.overdue ? 'Overdue' : 'Nothing overdue'}</span>
          </div>
          <div className="fig">
            <b>{rate ? `${money0(rate, c)}/h` : 'No data'}</b>
            <span>{totalHours ? `Earned per hour over ${totalHours.toFixed(0)}h` : 'Log time to see your hourly rate'}</span>
          </div>
        </div>

        <div className="sec">
          <h2>Collect next</h2>
          <Link to="/payments" className="textlink">All payments</Link>
        </div>
        <div className="rows">
          {collect.length === 0 && <Empty>No payments waiting. Add installments inside a project to track them here.</Empty>}
          {collect.map((p) => {
            const late = p.due_date && p.due_date < today()
            return (
              <Link key={p.id} to={`/projects/${p.project_id}`} className={`row ${late ? 'late' : ''}`}>
                <div className="grow">
                  <strong>{pName(p.project_id)}</strong>
                  <div className={`sub ${late ? 'due-text' : ''}`}>
                    {p.label}, {p.due_date ? `${late ? 'was due' : 'due'} ${fmtDate(p.due_date)} (${relDays(p.due_date)})` : 'no due date'}
                  </div>
                </div>
                <span className="amt">{money(p.amount, byId[p.project_id]?.currency)}</span>
              </Link>
            )
          })}
        </div>

        <div className="sec">
          <h2>Income by month</h2>
          <span className="sub">{c}</span>
        </div>
        <BarChart data={months} format={compact} />
      </div>

      <aside className="dash-side">
        <div className="sec">
          <h2>Needs attention</h2>
        </div>
        <div className="rows">
          {attentionCount === 0 && <Empty>Nothing open. No tickets, change requests or expiring support.</Empty>}
          {openTickets.map((x) => (
            <Link key={x.id} to={`/projects/${x.project_id}`} className="row">
              <span className="lead"><LifeBuoy /></span>
              <div className="grow">
                <strong>{x.title}</strong>
                <div className="sub">Support ticket on {pName(x.project_id)}</div>
              </div>
              <StatusBadge s={x.status} />
            </Link>
          ))}
          {openChanges.map((x) => (
            <Link key={x.id} to={`/projects/${x.project_id}`} className="row">
              <span className="lead"><GitPullRequestArrow /></span>
              <div className="grow">
                <strong>{x.title}</strong>
                <div className="sub">Change request on {pName(x.project_id)}</div>
              </div>
              <StatusBadge s={x.status} />
            </Link>
          ))}
          {supportEnding.map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="row">
              <span className="lead"><CalendarClock /></span>
              <div className="grow">
                <strong>{p.title}</strong>
                <div className="sub">Free support ends {relDays(p.support_until)}. Offer a maintenance plan?</div>
              </div>
            </Link>
          ))}
        </div>

        <div className="sec">
          <h2>Deadlines</h2>
        </div>
        <div className="rows">
          {deadlines.length === 0 && <Empty>No active project has a deadline.</Empty>}
          {deadlines.map((p) => {
            const n = daysFromToday(p.due_at)
            const late = n < 0
            return (
              <Link key={p.id} to={`/projects/${p.id}`} className="row">
                <div className={`countdown ${late ? 'late' : ''}`}>
                  {Math.abs(n)}
                  <small>{late ? 'days late' : n === 1 ? 'day left' : 'days left'}</small>
                </div>
                <div className="grow">
                  <strong>{p.title}</strong>
                  <div className="sub">{fmtDate(p.due_at)}</div>
                </div>
                <StatusBadge s={p.status} />
              </Link>
            )
          })}
        </div>
      </aside>
    </div>
  )
}
