import { today, monthKey } from './format'

const num = (v) => Number(v) || 0
const sum = (arr, f) => arr.reduce((s, x) => s + num(f(x)), 0)

export const COUNTED_CHANGE = ['approved', 'in_progress', 'done']

export function projectFinance(p, payments, changes) {
  const mine = payments.filter((x) => x.project_id === p.id)
  const t = today()
  const paid = sum(mine.filter((x) => x.status === 'paid'), (x) => x.amount)
  const pending = sum(mine.filter((x) => x.status === 'pending'), (x) => x.amount)
  const overdue = sum(
    mine.filter((x) => x.status === 'pending' && x.due_date && x.due_date < t),
    (x) => x.amount,
  )
  const extraUnpaid = sum(
    changes.filter(
      (c) => c.project_id === p.id && COUNTED_CHANGE.includes(c.status) && !c.is_paid,
    ),
    (c) => c.extra_cost,
  )
  const total = num(p.total_price)
  const remaining = Math.max(total - paid, 0) + extraUnpaid
  const unscheduled = Math.max(total - paid - pending, 0)
  return {
    total,
    paid,
    pending,
    overdue,
    extraUnpaid,
    remaining,
    unscheduled,
    pct: total > 0 ? Math.min(100, (paid / total) * 100) : 0,
  }
}

// Totals grouped by currency, ignoring cancelled projects.
export function totalsByCurrency(projects, payments, changes) {
  const out = {}
  for (const p of projects) {
    if (p.status === 'cancelled' || p.status === 'lead') continue
    const f = projectFinance(p, payments, changes)
    const c = (out[p.currency] ||= { contracted: 0, paid: 0, remaining: 0, overdue: 0, month: 0 })
    c.contracted += f.total
    c.paid += f.paid
    c.remaining += f.remaining
    c.overdue += f.overdue
  }
  const mk = monthKey(today())
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]))
  for (const pay of payments) {
    const p = byId[pay.project_id]
    if (!p || pay.status !== 'paid') continue
    if (monthKey(pay.paid_at) === mk) {
      const c = (out[p.currency] ||= { contracted: 0, paid: 0, remaining: 0, overdue: 0, month: 0 })
      c.month += num(pay.amount)
    }
  }
  return out
}

export function incomeByMonth(projects, payments, currency, months) {
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]))
  return months.map((m) => ({
    ...m,
    value: sum(
      payments.filter(
        (x) =>
          x.status === 'paid' &&
          monthKey(x.paid_at) === m.key &&
          byId[x.project_id]?.currency === currency,
      ),
      (x) => x.amount,
    ),
  }))
}

export function hoursForProject(projectId, entries) {
  return sum(entries.filter((e) => e.project_id === projectId), (e) => e.minutes) / 60
}
