import { useContext } from 'react'
import { SessionContext } from './SessionContextValue.js'
export * from './SessionContext.jsx'

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider')
  }
  return context
}

export default SessionContext
