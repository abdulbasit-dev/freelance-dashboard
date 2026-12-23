import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { money, money0 } from '../lib/format'
import { totalsByCurrency, projectFinance } from '../lib/stats'
import { Empty, Segmented } from '../components/ui'

// Home is deliberately small: how much you are owed, and who still owes it.
export default function Dashboard() {
  const { projects, payments, change_requests, support_tickets } = useData()

  const totals = useMemo(() => totalsByCurrency(projects, payments, change_requests), [projects, payments, change_requests])
  const currencies = Object.keys(totals)
  const [cur, setCur] = useState('')
  const c = cur && totals[cur] ? cur : currencies.includes('USD') ? 'USD' : currencies[0] || 'USD'
  const t = totals[c] || { contracted: 0, paid: 0, remaining: 0 }

  const owing = useMemo(
    () =>
      projects
        .filter((p) => p.currency === c && !['cancelled', 'lead'].includes(p.status))
        .map((p) => ({ p, f: projectFinance(p, payments, change_requests) }))
        .filter((x) => x.f.remaining > 0)
        .sort((a, b) => b.f.overdue - a.f.overdue || b.f.remaining - a.f.remaining),
    [projects, payments, change_requests, c],
  )

  const openItems =
    support_tickets.filter((x) => x.status !== 'resolved').length +
    change_requests.filter((x) => ['requested', 'approved', 'in_progress'].includes(x.status)).length

  return (
    <div className="home">
      {currencies.length > 1 && (
        <div className="home-head">
          <span />
          <Segmented value={c} onChange={setCur} options={currencies.map((x) => ({ value: x, label: x, text: x }))} />
        </div>
      )}

      <section className="hero" aria-label="Money owed to you">
        <p className="hero-label">Still owed to you</p>
        <div className="hero-num">{money0(t.remaining, c)}</div>
        {projects.length === 0 ? (
          <p className="hero-sub">
            Nothing tracked yet. <Link to="/projects" className="textlink">Add your first project</Link> and this page fills in.
          </p>
        ) : (
          <p className="hero-sub">
            You have received {money0(t.paid, c)} of {money0(t.contracted, c)}.
          </p>
        )}
      </section>

      <div className="sec">
        <h2>Who still owes you</h2>
        <Link to="/projects" className="textlink">All projects</Link>
      </div>
      <div className="rows">
        {owing.length === 0 && <Empty>Everyone has paid in full.</Empty>}
        {owing.map(({ p, f }) => (
          <Link key={p.id} to={`/projects/${p.id}`} className={`row ${f.overdue ? 'late' : ''}`}>
            <div className="grow">
              <strong>{p.title}</strong>
              <div className={`sub ${f.overdue ? 'due-text' : ''}`}>
                {f.overdue ? `${money(f.overdue, c)} is overdue. ` : ''}
                {p.brought_by ? `Brought by ${p.brought_by}. ` : ''}
                {money(f.paid, c)} received of {money(f.total, c)}
              </div>
            </div>
            <span className="amt">{money(f.remaining, c)}</span>
          </Link>
        ))}
      </div>

      {openItems > 0 && (
        <p className="home-note">
          {openItems} open support ticket{openItems === 1 ? '' : 's'} or change request{openItems === 1 ? '' : 's'}.{' '}
          <Link to="/projects" className="textlink">Open projects</Link>
        </p>
      )}
    </div>
  )
}
