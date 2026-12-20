import { createContext, useContext, useState } from 'react'

// Vault passphrase lives only in memory for the current tab session.
const V = createContext(null)
export const useVault = () => useContext(V)

export function VaultProvider({ children }) {
  const [pass, setPass] = useState('')
  return <V.Provider value={{ pass, unlocked: !!pass, unlock: setPass, lock: () => setPass('') }}>{children}</V.Provider>
}
