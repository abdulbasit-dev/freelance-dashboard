import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, CalendarCheck, FolderKanban, HandCoins, PiggyBank, Wallet } from 'lucide-react'
import { useData } from '../lib/data'
import { fmtDate, money, money0 } from '../lib/format'
import { totalsByCurrency, projectFinance } from '../lib/stats'
import { Empty, Segmented } from '../components/ui'

function Stat({ label, value, note, icon: Icon, tone, to }) {
  const body = (
    <>
      <div className="hstat-text">
        <span className="hstat-label">{label}</span>
        <b className="hstat-value">{value}</b>
        {note && <span className="hstat-note">{note}</span>}
      </div>
      <span className="hstat-icon" style={{ '--tone': `var(--${tone})` }}>
        <Icon />
      </span>
    </>
  )
  return to ? (
    <Link to={to} className="hcard hstat">{body}</Link>
  ) : (
    <div className="hcard hstat">{body}</div>
  )
}

export default function Dashboard() {
  const { projects, payments, change_requests } = useData()

  const totals = useMemo(() => totalsByCurrency(projects, payments, change_requests), [projects, payments, change_requests])
  const currencies = Object.keys(totals)
  const [cur, setCur] = useState('')
  const c = cur && totals[cur] ? cur : currencies.includes('USD') ? 'USD' : currencies[0] || 'USD'
  const t = totals[c] || { contracted: 0, paid: 0, remaining: 0, overdue: 0, month: 0 }

  const byId = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])
  const owing = useMemo(
    () =>
      projects
        .filter((p) => p.currency === c && !['cancelled', 'lead'].includes(p.status))
        .map((p) => ({ p, f: projectFinance(p, payments, change_requests) }))
        .filter((x) => x.f.remaining > 0)
        .sort((a, b) => b.f.overdue - a.f.overdue || b.f.remaining - a.f.remaining),
    [projects, payments, change_requests, c],
  )
  const recent = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'paid' && byId[p.project_id]?.currency === c)
        .sort((a, b) => (b.paid_at || '').localeCompare(a.paid_at || ''))
        .slice(0, 6),
    [payments, byId, c],
  )
  const activeCount = projects.filter((p) => ['active', 'review', 'support'].includes(p.status)).length

  return (
    <div className="home">
      {currencies.length > 1 && (
        <div className="home-head">
          <span />
          <Segmented value={c} onChange={setCur} options={currencies.map((x) => ({ value: x, label: x, text: x }))} />
        </div>
      )}

      <div className="hgrid">
        <Stat label="Still owed to you" value={money0(t.remaining, c)} note={`From ${owing.length} project${owing.length === 1 ? "" : "s"}`} icon={HandCoins} tone="wait" to="/payments" />
        <Stat label="Received so far" value={money0(t.paid, c)} note={`of ${money0(t.contracted, c)} contracted`} icon={PiggyBank} tone="paid" />
        <Stat label="Received this month" value={money0(t.month, c)} icon={CalendarCheck} tone="active" />
        <Stat label="Active projects" value={String(activeCount)} note={`${projects.length} in total`} icon={FolderKanban} tone="brass" to="/projects" />
        <Stat label="Total contracted" value={money0(t.contracted, c)} icon={Wallet} tone="support" />
        <Stat label="Overdue" value={money0(t.overdue, c)} note={t.overdue ? 'Past its due date' : 'Nothing overdue'} icon={AlertTriangle} tone={t.overdue ? 'due' : 'idle'} />
      </div>

      <div className="hgrid two">
        <section className="hcard">
          <header className="hcard-head">
            <h2>Who still owes you</h2>
            <Link to="/payments" className="btn small">View</Link>
          </header>
          <div className="hlist">
            {owing.length === 0 && <Empty>Everyone has paid in full.</Empty>}
            {owing.map(({ p, f }) => (
              <Link key={p.id} to={`/projects/${p.id}`} className="hrow">
                <div className="grow">
                  <strong>{p.title}</strong>
                  <div className="sub">{p.brought_by ? `Brought by ${p.brought_by}` : `${money(f.paid, c)} received`}</div>
                </div>
                <div className="right">
                  <div className={`amt ${f.overdue ? 'due-text' : ''}`}>{money(f.remaining, c)}</div>
                  <div className="sub">{money(f.paid, c)} of {money(f.total, c)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="hcard">
          <header className="hcard-head">
            <h2>Recent payments</h2>
            <Link to="/payments" className="btn small">View</Link>
          </header>
          <div className="hlist">
            {recent.length === 0 && <Empty>No payments received yet.</Empty>}
            {recent.map((r) => (
              <Link key={r.id} to={`/projects/${r.project_id}`} className="hrow">
                <div className="grow">
                  <strong>{byId[r.project_id]?.title}</strong>
                  <div className="sub">{r.label}, {fmtDate(r.paid_at)}</div>
                </div>
                <div className="amt paid-text">{money(r.amount, c)}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
