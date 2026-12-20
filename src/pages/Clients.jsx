import { useState } from 'react'
import { useData } from '../lib/data'
import { money } from '../lib/format'
import { clientFields } from '../lib/forms'
import { Card, Empty, FormSheet, PageHeader } from '../components/ui'

export default function Clients() {
  const { clients, projects, save, remove } = useData()
  const [form, setForm] = useState(null)

  return (
    <>
      <PageHeader title="Clients" right={<button className="btn primary" onClick={() => setForm({})}>+ New</button>} />
      <Card className="list">
        {clients.length === 0 && <Empty>No clients yet.</Empty>}
        {clients.map((c) => {
          const mine = projects.filter((p) => p.client_id === c.id)
          const totals = {}
          mine.forEach((p) => (totals[p.currency] = (totals[p.currency] || 0) + Number(p.total_price)))
          return (
            <div key={c.id} className="row clickable" onClick={() => setForm(c)}>
              <div>
                <strong>{c.name}</strong>
                <div className="muted small">
                  {[c.company, c.email, c.phone].filter(Boolean).join(' · ') || 'No contact details'}
                </div>
              </div>
              <div className="right small">
                <div>{mine.length} project(s)</div>
                <div className="muted">{Object.entries(totals).map(([cur, v]) => money(v, cur)).join(' + ')}</div>
              </div>
            </div>
          )
        })}
      </Card>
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
