import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun, X } from 'lucide-react'
import { getTheme, setTheme } from '../lib/theme'
import { alertError, confirmDelete, toast } from '../lib/alerts'
import { titleCase } from '../lib/format'

export function StatusBadge({ s }) {
  return <span className={`pill ${s}`}>{titleCase(s)}</span>
}

export function Card({ children, className = '', ...rest }) {
  return (
    <div className={className} {...rest}>
      {children}
    </div>
  )
}

export function Progress({ pct }) {
  return (
    <div className="meter" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${pct}%` }} />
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

export function Segmented({ value, onChange, options }) {
  return (
    <div className="seg" role="group">
      {options.map((o) => (
        <button key={o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} aria-pressed={value === o.value} aria-label={o.label}>
          {o.icon}
          {o.text}
        </button>
      ))}
    </div>
  )
}

export function ThemeSwitch() {
  const [t, setT] = useState(getTheme)
  const pick = (v) => {
    setTheme(v)
    setT(v)
  }
  return (
    <Segmented
      value={t}
      onChange={pick}
      options={[
        { value: 'system', label: 'Match system', icon: <Monitor /> },
        { value: 'light', label: 'Light', icon: <Sun /> },
        { value: 'dark', label: 'Dark', icon: <Moon /> },
      ]}
    />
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
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const defaultsFor = (fields) => Object.fromEntries(fields.map((f) => [f.name, f.default ?? '']))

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

  const set = (k, val) => setV((s) => ({ ...s, [k]: val }))

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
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
      toast(initial?.id ? 'Changes saved' : 'Added')
      onClose()
    } catch (ex) {
      alertError(ex.message || 'Try again.', 'Could not save')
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
                  const opt = typeof o === 'string' ? { value: o, label: titleCase(o) } : o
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
        <div className="form-actions">
          {onDelete && initial?.id && (
            <button
              type="button"
              className="btn danger"
              onClick={async () => {
                if (!(await confirmDelete('This will be deleted permanently.'))) return
                setBusy(true)
                try {
                  await onDelete(initial.id)
                  toast('Deleted')
                  onClose()
                } catch (ex) {
                  alertError(ex.message, 'Could not delete')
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
    <div>
      <div className="bars">
        {data.map((d, i) => (
          <div key={d.key} className={`bar-col ${i === data.length - 1 ? 'now' : ''}`} title={format(d.value)}>
            <div className="bar-val">{d.value ? format(d.value, true) : ''}</div>
            <div className="bar-track">
              <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="bar-labels">
        {data.map((d) => (
          <span key={d.key}>{d.label}</span>
        ))}
      </div>
    </div>
  )
}
