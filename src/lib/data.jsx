import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

const TABLES = [
  'clients',
  'projects',
  'payments',
  'project_links',
  'credentials',
  'support_tickets',
  'change_requests',
  'time_entries',
  'project_files',
]

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

const empty = () => Object.fromEntries(TABLES.map((t) => [t, []]))

export function DataProvider({ user, children }) {
  const [db, setDb] = useState(empty)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTable = useCallback(async (t) => {
    const { data, error } = await supabase.from(t).select('*').order('created_at', { ascending: false })
    if (error) throw error
    setDb((d) => ({ ...d, [t]: data }))
  }, [])

  const loadAll = useCallback(async () => {
    setError('')
    try {
      const results = await Promise.all(
        TABLES.map((t) => supabase.from(t).select('*').order('created_at', { ascending: false })),
      )
      const next = {}
      results.forEach((r, i) => {
        if (r.error) throw r.error
        next[TABLES[i]] = r.data
      })
      setDb(next)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAll()
  }, [loadAll, user.id])

  const save = useCallback(
    async (table, row) => {
      const { id, ...rest } = row
      const q = id
        ? supabase.from(table).update(rest).eq('id', id)
        : supabase.from(table).insert(rest)
      const { data, error } = await q.select().single()
      if (error) throw error
      await loadTable(table)
      return data
    },
    [loadTable],
  )

  const remove = useCallback(
    async (table, id) => {
      const { error } = await supabase.from(table).delete().eq('id', id)
      if (error) throw error
      if (table === 'projects') await loadAll()
      else await loadTable(table)
    },
    [loadTable, loadAll],
  )

  const value = useMemo(
    () => ({ ...db, loading, error, save, remove, reload: loadAll, user }),
    [db, loading, error, save, remove, loadAll, user],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
