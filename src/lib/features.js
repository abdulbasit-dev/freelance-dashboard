import {
  BellRing, CalendarClock, ChartColumn, Coins, Download, FileText, Folder, GitPullRequestArrow, Hourglass,
  KeyRound, Landmark, LifeBuoy, Link2, MessageCircle, Paperclip, Receipt, Repeat, Share2, ShieldCheck,
  Smartphone, Timer, UserPlus, Users, Wallet,
} from 'lucide-react'

export const LIVE = [
  {
    group: 'Projects and clients',
    items: [
      { icon: Folder, name: 'Every project in one place', text: 'Title, description, status from lead to support, start, deadline and finish dates, tech stack and private notes.' },
      { icon: UserPlus, name: 'Who brought it to you', text: 'Record whether it came direct, by referral, from a platform or a company, and the name of the person who sent it.' },
      { icon: Users, name: 'Clients', text: 'Contact details, every project per client and the total value of the work you did for them.' },
    ],
  },
  {
    group: 'Money',
    items: [
      { icon: Wallet, name: 'Payment installments', text: 'Split a price into deposits and milestones, mark each one paid, and always see what is left to receive.' },
      { icon: BellRing, name: 'Overdue payments', text: 'Late installments turn red and move to the top of Home and Money.' },
      { icon: Coins, name: 'Several currencies', text: 'USD, IQD and EUR are totaled separately and never mixed.' },
      { icon: ChartColumn, name: 'Income and hourly rate', text: 'A six-month income chart, and what each project really earns per hour once you log your time.' },
    ],
  },
  {
    group: 'After delivery',
    items: [
      { icon: LifeBuoy, name: 'Support tickets', text: 'Log problems clients report after launch and see which ones are still open.' },
      { icon: CalendarClock, name: 'Free-support reminder', text: 'Home warns you two weeks before a free-support period ends, so you can offer a maintenance plan.' },
      { icon: GitPullRequestArrow, name: 'Change requests', text: 'Track scope changes and their extra cost. Unpaid extras are added to what you are owed.' },
      { icon: Timer, name: 'Time log', text: 'Record hours against each project.' },
    ],
  },
  {
    group: 'Handover, safety and access',
    items: [
      { icon: Link2, name: 'Project links', text: 'Live site, staging, repository and design files, one tap away.' },
      { icon: KeyRound, name: 'Password vault', text: 'Client logins are encrypted in your browser with a passphrase only you know. The database never sees them in plain text.' },
      { icon: Paperclip, name: 'Private files', text: 'Keep contracts, briefs and invoices with the project, up to 50 MB each.' },
      { icon: Download, name: 'Backup export', text: 'Download everything as JSON, or your projects as a CSV file.' },
      { icon: ShieldCheck, name: 'Private sign-in', text: 'Username and password, stays signed in for a year, and every record is visible only to you.' },
      { icon: Smartphone, name: 'Built for your phone', text: 'Designed phone-first, installable from the browser to your Home Screen, with light and dark themes.' },
    ],
  },
]

export const IDEAS = [
  { icon: FileText, name: 'Invoice PDFs', text: 'Create a branded invoice from any installment and send it to the client.' },
  { icon: MessageCircle, name: 'Payment reminders', text: 'One tap to send a polite reminder by WhatsApp or email when an installment is late.' },
  { icon: Share2, name: 'Client progress link', text: 'A read-only page where a client can follow status and payments without seeing anything else.' },
  { icon: Repeat, name: 'Monthly retainers', text: 'Maintenance plans with renewal dates and automatic payment schedules.' },
  { icon: Receipt, name: 'Expenses and profit', text: 'Track hosting, tools and subcontractors per project to see real profit.' },
  { icon: Landmark, name: 'Yearly summary', text: 'Income by client and by month for the whole year, ready for your records.' },
  { icon: Hourglass, name: 'Deadline warnings', text: 'A push notification the day before a deadline or a due payment.' },
]
