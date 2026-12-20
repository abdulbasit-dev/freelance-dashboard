import { useEffect, useState } from 'react'

export function Badge({ tone = 'gray', children }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

export const STATUS_TONE = {
  lead: 'gray',
  active: 'blue',
  review: 'amber',
  delivered: 'green',
  support: 'violet',
  paused: 'gray',
  cancelled: 'red',
  pending: 'amber',
  paid: 'green',
  open: 'red',
  in_progress: 'blue',
  resolved: 'green',
  requested: 'amber',
  approved: 'blue',
  done: 'green',
  rejected: 'red',
}

export function StatusBadge({ s }) {
  return <Badge tone={STATUS_TONE[s] || 'gray'}>{String(s).replace('_', ' ')}</Badge>
}

export function Card({ children, className = '', ...rest }) {
  return (
    <div className={`card ${className}`} {...rest}>
      {children}
    </div>
  )
}

export function Stat({ label, value, tone, sub }) {
  return (
    <div className={`stat ${tone || ''}`}>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export function Progress({ pct }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>
}

export function PageHeader({ title, right }) {
  return (
    <header className="page-header">
      <h1>{title}</h1>
      <div>{right}</div>
    </header>
  )
}

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', h)
      document.body.style.overflow = ''
    }
  }, [onClose])
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const defaultsFor = (fields) =>
  Object.fromEntries(fields.map((f) => [f.name, f.default ?? (f.type === 'tags' ? '' : '')]))

export function FormSheet({ title, fields, initial, onSave, onClose, onDelete }) {
  const [v, setV] = useState(() => {
    const base = { ...defaultsFor(fields), ...(initial || {}) }
    for (const f of fields) {
      if (f.type === 'tags' && Array.isArray(base[f.name])) base[f.name] = base[f.name].join(', ')
      if (base[f.name] === null || base[f.name] === undefined) base[f.name] = ''
    }
    return base
  })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const set = (k, val) => setV((s) => ({ ...s, [k]: val }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const out = {}
      for (const f of fields) {
        let val = v[f.name]
        if (f.type === 'number') val = val === '' ? (f.required ? 0 : null) : Number(val)
        else if (f.type === 'tags')
          val = String(val)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        else if (f.type === 'checkbox') val = !!val
        else if (val === '') val = f.required ? '' : null
        out[f.name] = val
      }
      if (initial?.id) out.id = initial.id
      await onSave(out)
      onClose()
    } catch (ex) {
      setErr(ex.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {fields.map((f) => (
          <label key={f.name} className={f.type === 'checkbox' ? 'check' : ''}>
            <span>{f.label}</span>
            {f.type === 'textarea' ? (
              <textarea rows={3} value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />
            ) : f.type === 'select' ? (
              <select value={v[f.name]} onChange={(e) => set(f.name, e.target.value)} required={f.required}>
                {f.options.map((o) => {
                  const opt = typeof o === 'string' ? { value: o, label: o } : o
                  return (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  )
                })}
              </select>
            ) : f.type === 'checkbox' ? (
              <input type="checkbox" checked={!!v[f.name]} onChange={(e) => set(f.name, e.target.checked)} />
            ) : (
              <input
                type={f.type === 'tags' ? 'text' : f.type || 'text'}
                inputMode={f.type === 'number' ? 'decimal' : undefined}
                step={f.type === 'number' ? 'any' : undefined}
                value={v[f.name]}
                required={f.required}
                placeholder={f.placeholder}
                autoComplete="off"
                onChange={(e) => set(f.name, e.target.value)}
              />
            )}
          </label>
        ))}
        {err && <p className="error">{err}</p>}
        <div className="form-actions">
          {onDelete && initial?.id && (
            <button
              type="button"
              className="btn danger"
              onClick={async () => {
                if (!confirm('Delete this permanently?')) return
                setBusy(true)
                try {
                  await onDelete(initial.id)
                  onClose()
                } catch (ex) {
                  setErr(ex.message)
                  setBusy(false)
                }
              }}
            >
              Delete
            </button>
          )}
          <button className="btn primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Sheet>
  )
}

export function BarChart({ data, format }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <div className="bars">
      {data.map((d) => (
        <div key={d.key} className="bar-col" title={format(d.value)}>
          <div className="bar-val">{d.value ? format(d.value, true) : ''}</div>
          <div className="bar-track">
            <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <div className="bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  )
}
