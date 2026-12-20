import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Pencil, Plus } from 'lucide-react'
import { useData } from '../lib/data'
import { useVault } from '../lib/vault'
import { alertError, confirmDelete, toast } from '../lib/alerts'
import { supabase } from '../lib/supabase'
import { decryptText, encryptText } from '../lib/crypto'
import { fmtDate, hours, money, relDays, today } from '../lib/format'
import { hoursForProject, projectFinance } from '../lib/stats'
import {
  changeFields,
  linkFields,
  paymentFields,
  projectFields,
  SOURCES,
  ticketFields,
  timeFields,
} from '../lib/forms'
import { Empty, FormSheet, PageHeader, Progress, StatusBadge } from '../components/ui'

const TABS = [
  ['overview', 'Overview'],
  ['payments', 'Payments'],
  ['links', 'Links'],
  ['access', 'Access'],
  ['support', 'Support'],
  ['changes', 'Changes'],
  ['time', 'Time'],
  ['files', 'Files'],
]

export default function ProjectDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const d = useData()
  const [tab, setTab] = useState('overview')
  const [editing, setEditing] = useState(false)
  const p = d.projects.find((x) => x.id === id)

  const fin = useMemo(() => (p ? projectFinance(p, d.payments, d.change_requests) : null), [p, d.payments, d.change_requests])
  if (!p) {
    return (
      <div>
        <Empty>
          Project not found. <Link to="/projects">Back to projects</Link>
        </Empty>
      </div>
    )
  }
  const client = d.clients.find((c) => c.id === p.client_id)
  const h = hoursForProject(p.id, d.time_entries)
  const mine = (rows) => rows.filter((r) => r.project_id === p.id)

  return (
    <>
      <Link to="/projects" className="textlink" style={{ display: 'inline-flex', alignItems: 'center', gap: 2, marginBottom: 4 }}>
        <ChevronLeft size={16} /> All projects
      </Link>
      <PageHeader
        title={p.title}
        right={
          <button className="btn" onClick={() => setEditing(true)}>
            <Pencil /> Edit
          </button>
        }
      />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
        <StatusBadge s={p.status} />
        <span className="sub">
          {money(fin.paid, p.currency)} paid of {money(fin.total, p.currency)} ({Math.round(fin.pct)}%)
        </span>
      </div>
      <Progress pct={fin.pct} />
      <div className="figs four">
        <div className="fig wait">
          <b>{money(fin.remaining, p.currency)}</b>
          <span>Left to receive</span>
        </div>
        <div className={`fig ${fin.overdue ? 'due' : ''}`}>
          <b>{money(fin.overdue, p.currency)}</b>
          <span>Overdue</span>
        </div>
        <div className="fig">
          <b>{money(fin.unscheduled, p.currency)}</b>
          <span>Not scheduled yet</span>
        </div>
        <div className="fig">
          <b>{h ? `${money(fin.paid / h, p.currency)}/h` : 'No data'}</b>
          <span>{h ? `Earned per hour over ${h.toFixed(1)}h` : 'Log time to see your rate'}</span>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview p={p} client={client} />}

      {tab === 'payments' && (
        <RecordList
          table="payments"
          projectId={p.id}
          rows={mine(d.payments).sort((a, b) => (a.due_date || '9999').localeCompare(b.due_date || '9999'))}
          fields={paymentFields}
          addLabel="Add payment"
          empty="No payments yet. Split the price into installments to track what is left."
          prepare={(row) => ({ ...row, paid_at: row.status === 'paid' ? row.paid_at || today() : null })}
          render={(r) => (
            <>
              <div>
                <strong>{r.label}</strong>
                <div className="muted small">
                  {r.status === 'paid'
                    ? `Paid ${fmtDate(r.paid_at)}${r.method ? `, ${r.method}` : ''}`
                    : r.due_date
                      ? `Due ${fmtDate(r.due_date)} (${relDays(r.due_date)})`
                      : 'No due date'}
                </div>
              </div>
              <div className="right">
                <strong>{money(r.amount, p.currency)}</strong>
                <div>
                  {r.status === 'pending' && r.due_date && r.due_date < today() ? (
                    <span className="pill overdue">overdue</span>
                  ) : (
                    <StatusBadge s={r.status} />
                  )}
                </div>
              </div>
            </>
          )}
          extra={(r) =>
            r.status === 'pending' && (
              <button
                className="btn small"
                onClick={(e) => {
                  e.stopPropagation()
                  d.save('payments', { id: r.id, status: 'paid', paid_at: today() })
                }}
              >
                Mark paid
              </button>
            )
          }
        />
      )}

      {tab === 'links' && (
        <RecordList
          table="project_links"
          projectId={p.id}
          rows={mine(d.project_links)}
          fields={linkFields}
          addLabel="Add link"
          empty="Add the live site, repo, staging, design files…"
          openUrl={(r) => r.url}
          render={(r) => (
            <div>
              <strong>{r.label}</strong>
              <div className="muted small ellipsis">{r.url}</div>
            </div>
          )}
        />
      )}

      {tab === 'access' && <Access project={p} rows={mine(d.credentials)} />}

      {tab === 'support' && (
        <>
          {p.support_until && (
            <p className="muted small">
              Free support {p.support_until >= today() ? 'ends' : 'ended'} {fmtDate(p.support_until)} ({relDays(p.support_until)})
            </p>
          )}
          <RecordList
            table="support_tickets"
            projectId={p.id}
            rows={mine(d.support_tickets)}
            fields={ticketFields}
            addLabel="New support ticket"
            empty="No support tickets. Log bugs or questions the client sends after delivery."
            prepare={(row) => ({
              ...row,
              opened_at: row.opened_at || today(),
              resolved_at: row.status === 'resolved' ? row.resolved_at || today() : null,
            })}
            render={(r) => (
              <>
                <div>
                  <strong>{r.title}</strong>
                  <div className="muted small">
                    Opened {fmtDate(r.opened_at)}
                    {r.resolved_at ? `, resolved ${fmtDate(r.resolved_at)}` : ''}
                  </div>
                </div>
                <StatusBadge s={r.status} />
              </>
            )}
          />
        </>
      )}

      {tab === 'changes' && (
        <RecordList
          table="change_requests"
          projectId={p.id}
          rows={mine(d.change_requests)}
          fields={changeFields}
          addLabel="New change request"
          empty="Scope changes the client asks for go here, with any extra cost."
          prepare={(row) => ({
            ...row,
            requested_at: row.requested_at || today(),
            completed_at: row.status === 'done' ? row.completed_at || today() : null,
          })}
          render={(r) => (
            <>
              <div>
                <strong>{r.title}</strong>
                <div className="muted small">
                  Requested {fmtDate(r.requested_at)}
                  {Number(r.extra_cost) > 0 ? `, ${money(r.extra_cost, p.currency)} ${r.is_paid ? 'paid' : 'extra'}` : ', no extra cost'}
                </div>
              </div>
              <StatusBadge s={r.status} />
            </>
          )}
        />
      )}

      {tab === 'time' && (
        <>
          <p className="muted small">Total tracked: {hours(h * 60)}</p>
          <RecordList
            table="time_entries"
            projectId={p.id}
            rows={mine(d.time_entries).sort((a, b) => b.entry_date.localeCompare(a.entry_date))}
            fields={timeFields}
            defaults={{ entry_date: today() }}
            addLabel="Log time"
            empty="Log hours to see what you really earn per hour."
            render={(r) => (
              <>
                <div>
                  <strong>{r.note || 'Work session'}</strong>
                  <div className="muted small">{fmtDate(r.entry_date)}</div>
                </div>
                <strong>{hours(r.minutes)}</strong>
              </>
            )}
          />
        </>
      )}

      {tab === 'files' && <Files project={p} rows={mine(d.project_files)} />}

      {editing && (
        <FormSheet
          title="Edit project"
          fields={projectFields(d.clients)}
          initial={p}
          onClose={() => setEditing(false)}
          onSave={(row) =>
            d.save('projects', {
              ...row,
              client_id: row.client_id || null,
              finished_at: row.status === 'delivered' && !row.finished_at ? today() : row.finished_at,
            })
          }
          onDelete={async (pid) => {
            await d.remove('projects', pid)
            nav('/projects')
          }}
        />
      )}
    </>
  )
}

function Overview({ p, client }) {
  const rows = [
    ['Client', client ? `${client.name}${client.company ? `, ${client.company}` : ''}` : '—'],
    ['Came from', SOURCES.find((x) => x.value === p.source)?.label.split(' (')[0] || '—'],
    ['Brought by', p.brought_by || '—'],
    ['Started', fmtDate(p.started_at)],
    ['Deadline', p.due_at ? `${fmtDate(p.due_at)} (${relDays(p.due_at)})` : '—'],
    ['Finished', fmtDate(p.finished_at)],
    ['Free support until', fmtDate(p.support_until)],
  ]
  return (
    <div>
      {p.description && <p className="pre" style={{ margin: "18px 0 14px" }}>{p.description}</p>}
      <dl className="kv">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {p.tech_stack?.length > 0 && (
        <div className="chips">
          {p.tech_stack.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      )}
      {client && (client.email || client.phone) && (
        <p className="small">
          {client.email && <a href={`mailto:${client.email}`}>{client.email}</a>}
          {client.email && client.phone && ', '}
          {client.phone && <a href={`tel:${client.phone}`}>{client.phone}</a>}
        </p>
      )}
      {p.notes && (
        <>
          <h4 style={{ margin: '22px 0 6px', fontWeight: 600 }}>Private notes</h4>
          <p className="pre muted">{p.notes}</p>
        </>
      )}
    </div>
  )
}

// Generic list of child records with add / edit / delete.
function RecordList({ table, projectId, rows, fields, render, addLabel, empty, prepare, defaults, openUrl, extra }) {
  const { save, remove } = useData()
  const [form, setForm] = useState(null)
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '16px 0 14px' }}>
        <button className="btn" onClick={() => setForm({})}>
          <Plus /> {addLabel}
        </button>
      </div>
      <div className="rows" style={{ borderTop: 0 }}>
        {rows.length === 0 && <Empty>{empty}</Empty>}
        {rows.map((r) => (
          <div key={r.id} className="row clickable" onClick={() => setForm(r)}>
            {render(r)}
            {openUrl && (
              <a
                className="btn small"
                href={openUrl(r)}
                target="_blank"
                rel="noreferrer noopener"
                onClick={(e) => e.stopPropagation()}
              >
                Open
              </a>
            )}
            {extra?.(r)}
          </div>
        ))}
      </div>
      {form && (
        <FormSheet
          title={form.id ? 'Edit' : 'Add'}
          fields={fields}
          initial={form.id ? form : defaults}
          onClose={() => setForm(null)}
          onSave={(row) => save(table, { ...(prepare ? prepare(row) : row), project_id: projectId })}
          onDelete={(rid) => remove(table, rid)}
        />
      )}
    </>
  )
}

function Access({ project, rows }) {
  const { save, remove } = useData()
  const vault = useVault()
  const [pass, setPass] = useState('')
  const [form, setForm] = useState(null)
  const [shown, setShown] = useState({})

  async function unlock(e) {
    e.preventDefault()
    const probe = rows.find((r) => r.secret_encrypted)
    if (probe) {
      try {
        await decryptText(pass, probe.secret_encrypted)
      } catch {
        return alertError('That is not the passphrase you used before.', 'Wrong passphrase')
      }
    }
    vault.unlock(pass)
    setPass('')
  }

  if (!vault.unlocked) {
    return (
      <div>
        <h3>Unlock the vault</h3>
        <p className="muted small">
          Passwords are encrypted in your browser with this passphrase before they reach the database. It is never stored.
          If you forget it, the saved passwords cannot be recovered. Use the same passphrase everywhere.
        </p>
        <form onSubmit={unlock} className="form">
          <label>
            <span>Vault passphrase</span>
            <input type="password" required minLength={8} value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="off" />
          </label>
          <button className="btn primary">Unlock</button>
        </form>
      </div>
    )
  }

  async function reveal(r) {
    if (shown[r.id] !== undefined) return setShown((s) => ({ ...s, [r.id]: undefined }))
    try {
      const v = r.secret_encrypted ? await decryptText(vault.pass, r.secret_encrypted) : ''
      setShown((s) => ({ ...s, [r.id]: v }))
    } catch {
      alertError('Was this saved with a different passphrase?', 'Could not decrypt')
    }
  }

  async function openEdit(r) {
    if (!r) return setForm({})
    try {
      const secret = r.secret_encrypted ? await decryptText(vault.pass, r.secret_encrypted) : ''
      setForm({ ...r, secret })
    } catch {
      alertError('Try the passphrase you used when you saved it.', 'Could not decrypt')
    }
  }

  const fields = [
    { name: 'label', label: 'What is it?', required: true, placeholder: 'cPanel, Hosting, Admin panel, DB…' },
    { name: 'url', label: 'Login URL', type: 'url' },
    { name: 'username', label: 'Username / email' },
    { name: 'secret', label: 'Password / token', type: 'password' },
    { name: 'notes', label: 'Notes', type: 'textarea' },
  ]

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '16px 0 14px' }}>
        <button className="btn" onClick={() => openEdit(null)}>
          <Plus /> Add access
        </button>
        <button className="btn" onClick={vault.lock}>
          Lock
        </button>
      </div>
      <div className="rows" style={{ borderTop: 0 }}>
        {rows.length === 0 && <Empty>Hosting, admin panels, databases — kept encrypted.</Empty>}
        {rows.map((r) => (
          <div key={r.id} className="row clickable" onClick={() => openEdit(r)}>
            <div className="grow">
              <strong>{r.label}</strong>
              <div className="muted small">{r.username || '—'}</div>
              {shown[r.id] !== undefined && <code className="secret">{shown[r.id] || '(empty)'}</code>}
            </div>
            <div className="actions" onClick={(e) => e.stopPropagation()}>
              <button className="btn small" onClick={() => reveal(r)}>
                {shown[r.id] !== undefined ? 'Hide' : 'Show'}
              </button>
              <button
                className="btn small"
                onClick={async () => {
                  try {
                    const v = await decryptText(vault.pass, r.secret_encrypted)
                    await navigator.clipboard.writeText(v)
                  } catch {
                    alertError('Your browser blocked copying.', 'Could not copy')
                  }
                }}
              >
                Copy
              </button>
            </div>
          </div>
        ))}
      </div>
      {form && (
        <FormSheet
          title={form.id ? 'Edit access' : 'Add access'}
          fields={fields}
          initial={form.id ? form : {}}
          onClose={() => setForm(null)}
          onSave={async ({ secret, ...row }) => {
            const secret_encrypted = secret ? await encryptText(vault.pass, secret) : null
            await save('credentials', { ...row, secret_encrypted, project_id: project.id })
          }}
          onDelete={(id) => remove('credentials', id)}
        />
      )}
    </>
  )
}

function Files({ project, rows }) {
  const { user, save, remove } = useData()
  const [busy, setBusy] = useState(false)

  async function upload(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const safe = file.name.replace(/[^\w.-]+/g, '_')
      const path = `${user.id}/${project.id}/${Date.now()}-${safe}`
      const { error } = await supabase.storage.from('project-files').upload(path, file, { contentType: file.type || undefined })
      if (error) throw error
      await save('project_files', {
        project_id: project.id,
        name: file.name,
        storage_path: path,
        size_bytes: file.size,
        mime_type: file.type || null,
      })
    } catch (ex) {
      alertError(ex.message, 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  async function open(r) {
    const { data, error } = await supabase.storage.from('project-files').createSignedUrl(r.storage_path, 120)
    if (error) return alertError(error.message, 'Could not open the file')
    window.open(data.signedUrl, '_blank', 'noopener')
  }

  async function del(r) {
    if (!(await confirmDelete(`${r.name} will be deleted permanently.`))) return
    await supabase.storage.from('project-files').remove([r.storage_path])
    await remove('project_files', r.id)
    toast('File deleted')
  }

  const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

  return (
    <>
      <label className="btn file-btn" style={{ margin: '16px 0 14px' }}>
        {busy ? 'Uploading…' : 'Upload a file (contract, brief, invoice)'}
        <input type="file" hidden onChange={upload} disabled={busy} />
      </label>
      <div className="rows" style={{ borderTop: 0 }}>
        {rows.length === 0 && <Empty>Keep contracts, briefs and invoices with the project. 50 MB max per file.</Empty>}
        {rows.map((r) => (
          <div key={r.id} className="row">
            <div className="grow">
              <strong className="ellipsis">{r.name}</strong>
              <div className="muted small">
                {size(r.size_bytes || 0)}, {fmtDate(r.created_at.slice(0, 10))}
              </div>
            </div>
            <div className="actions">
              <button className="btn small" onClick={() => open(r)}>
                Open
              </button>
              <button className="btn small danger" onClick={() => del(r)}>
                ✕
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
