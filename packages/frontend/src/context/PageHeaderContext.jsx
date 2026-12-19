import { useState, useCallback } from 'react'

import { PageHeaderContext } from './PageHeaderContextValue.js'

export function PageHeaderProvider({ children }) {
  const [header, setHeader] = useState(null)
  const resetHeader = useCallback(() => setHeader(null), [])

  return <PageHeaderContext.Provider value={{ header, setHeader, resetHeader }}>{children}</PageHeaderContext.Provider>
}
