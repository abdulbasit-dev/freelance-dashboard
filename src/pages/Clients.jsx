import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useData } from '../lib/data'
import { money } from '../lib/format'
import { clientFields } from '../lib/forms'
import { Empty, FormSheet, PageHeader } from '../components/ui'

export default function Clients() {
  const { clients, projects, save, remove } = useData()
  const [form, setForm] = useState(null)

  return (
    <>
      <PageHeader
        title="Clients"
        right={
          <button className="btn primary" onClick={() => setForm({})}>
            <Plus /> New client
          </button>
        }
      />
      <div className="rows">
        {clients.length === 0 && <Empty>No clients yet. Add one here, then pick them when you create a project.</Empty>}
        {clients.map((c) => {
          const mine = projects.filter((p) => p.client_id === c.id)
          const totals = {}
          mine.forEach((p) => (totals[p.currency] = (totals[p.currency] || 0) + Number(p.total_price)))
          return (
            <div key={c.id} className="row clickable" onClick={() => setForm(c)}>
              <div className="grow">
                <strong>{c.name}</strong>
                <div className="sub">
                  {[mine[0]?.brought_by ? `Brought by ${[...new Set(mine.map((p) => p.brought_by).filter(Boolean))].join(', ')}` : null, c.email, c.phone]
                    .filter(Boolean)
                    .join(', ') || 'No contact details'}
                </div>
              </div>
              <div className="right">
                <div className="amt">{Object.entries(totals).map(([cur, v]) => money(v, cur)).join(' and ') || '0'}</div>
                {mine.length > 1 && <div className="sub">{mine.length} projects</div>}
              </div>
            </div>
          )
        })}
      </div>
      {form && (
        <FormSheet
          title={form.id ? 'Edit client' : 'New client'}
          fields={clientFields}
          initial={form.id ? form : {}}
          onClose={() => setForm(null)}
          onSave={(row) => save('clients', row)}
          onDelete={(id) => remove('clients', id)}
        />
      )}
    </>
  )
}
