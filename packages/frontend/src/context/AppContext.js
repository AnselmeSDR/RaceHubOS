import { useContext } from 'react'
import { AppContext } from './AppContextValue.js'
export * from './AppContext.jsx'

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider')
  return context
}
