export const CURRENCIES = ['USD', 'IQD', 'EUR']
export const STATUSES = ['lead', 'active', 'review', 'delivered', 'support', 'paused', 'cancelled']
export const SOURCES = [
  { value: 'direct', label: 'Direct client' },
  { value: 'referral', label: 'Referral (someone brought it)' },
  { value: 'platform', label: 'Platform (Upwork, etc.)' },
  { value: 'company', label: 'Company / agency' },
  { value: 'other', label: 'Other' },
]

export function projectFields(clients) {
  return [
    { name: 'title', label: 'Project title', required: true },
    { name: 'description', label: 'Description', type: 'textarea' },
    {
      name: 'client_id',
      label: 'Client',
      type: 'select',
      options: [{ value: '', label: '— no client yet —' }, ...clients.map((c) => ({ value: c.id, label: c.company ? `${c.name} (${c.company})` : c.name }))],
    },
    { name: 'status', label: 'Status', type: 'select', options: STATUSES, default: 'active' },
    { name: 'source', label: 'How did it come to me?', type: 'select', options: SOURCES, default: 'direct' },
    { name: 'brought_by', label: 'Who brought it to me', placeholder: 'Name of the person / platform' },
    { name: 'total_price', label: 'Total price', type: 'number', required: true },
    { name: 'currency', label: 'Currency', type: 'select', options: CURRENCIES, default: 'USD' },
    { name: 'started_at', label: 'Start date', type: 'date' },
    { name: 'due_at', label: 'Deadline', type: 'date' },
    { name: 'finished_at', label: 'Finished on', type: 'date' },
    { name: 'support_until', label: 'Free support until', type: 'date' },
    { name: 'tech_stack', label: 'Tech stack (comma separated)', type: 'tags', placeholder: 'Laravel, React, MySQL' },
    { name: 'notes', label: 'Private notes', type: 'textarea' },
  ]
}

export const clientFields = [
  { name: 'name', label: 'Name', required: true },
  { name: 'company', label: 'Company' },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone / WhatsApp', type: 'tel' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export const paymentFields = [
  { name: 'label', label: 'Label', required: true, default: 'Installment', placeholder: 'Deposit, Milestone 2, Final…' },
  { name: 'amount', label: 'Amount', type: 'number', required: true },
  { name: 'due_date', label: 'Due date', type: 'date' },
  { name: 'status', label: 'Status', type: 'select', options: ['pending', 'paid'], default: 'pending' },
  { name: 'paid_at', label: 'Paid on', type: 'date' },
  { name: 'method', label: 'Method', placeholder: 'FIB, cash, bank transfer…' },
  { name: 'notes', label: 'Notes', type: 'textarea' },
]

export const linkFields = [
  { name: 'label', label: 'Label', required: true, placeholder: 'Live site, GitHub repo, Figma, Staging…' },
  { name: 'url', label: 'URL', type: 'url', required: true, placeholder: 'https://' },
]

export const ticketFields = [
  { name: 'title', label: 'Issue', required: true },
  { name: 'description', label: 'Details', type: 'textarea' },
  { name: 'status', label: 'Status', type: 'select', options: ['open', 'in_progress', 'resolved'], default: 'open' },
  { name: 'opened_at', label: 'Opened', type: 'date' },
  { name: 'resolved_at', label: 'Resolved', type: 'date' },
]

export const changeFields = [
  { name: 'title', label: 'Change request', required: true },
  { name: 'description', label: 'Details', type: 'textarea' },
  { name: 'status', label: 'Status', type: 'select', options: ['requested', 'approved', 'in_progress', 'done', 'rejected'], default: 'requested' },
  { name: 'extra_cost', label: 'Extra cost (0 if free)', type: 'number', default: 0 },
  { name: 'is_paid', label: 'Extra cost already paid', type: 'checkbox' },
  { name: 'requested_at', label: 'Requested on', type: 'date' },
  { name: 'completed_at', label: 'Completed on', type: 'date' },
]

export const timeFields = [
  { name: 'entry_date', label: 'Date', type: 'date', required: true },
  { name: 'minutes', label: 'Minutes worked', type: 'number', required: true, placeholder: '90' },
  { name: 'note', label: 'What did you do?' },
]
