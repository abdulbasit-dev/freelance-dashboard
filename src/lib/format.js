export function money(n, cur = 'USD') {
  if (cur === 'IQD') return `${Math.round(Number(n) || 0).toLocaleString('en-US')} IQD`
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: cur,
      minimumFractionDigits: 0,
      maximumFractionDigits: cur === 'IQD' ? 0 : 2,
    }).format(Number(n) || 0)
  } catch {
    return `${Number(n) || 0} ${cur}`
  }
}

export function money0(n, cur = 'USD') {
  if (cur === 'IQD') return `${Math.round(Number(n) || 0).toLocaleString('en-US')} IQD`
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Number(n) || 0)
  } catch {
    return `${Math.round(Number(n) || 0)} ${cur}`
  }
}

export const today = () => new Date().toLocaleDateString('sv-SE')

export function fmtDate(d) {
  if (!d) return '—'
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function daysFromToday(d) {
  if (!d) return null
  const a = new Date(today() + 'T00:00:00')
  const b = new Date(d + 'T00:00:00')
  return Math.round((b - a) / 86400000)
}

export function relDays(d) {
  const n = daysFromToday(d)
  if (n === null) return ''
  if (n === 0) return 'today'
  if (n === 1) return 'tomorrow'
  if (n === -1) return 'yesterday'
  return n > 0 ? `in ${n} days` : `${-n} days ago`
}

export function hours(minutes) {
  const h = (Number(minutes) || 0) / 60
  return h % 1 === 0 ? `${h}h` : `${h.toFixed(1)}h`
}

export function monthKey(d) {
  return d ? d.slice(0, 7) : ''
}

export function lastMonths(n) {
  const out = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('en-US', { month: 'short' }),
    })
  }
  return out
}

export const titleCase = (s) =>
  /[A-Z]/.test(String(s))
    ? String(s)
    : String(s)
        .replace(/_/g, ' ')
        .replace(/\b[a-z]/g, (c) => c.toUpperCase())
