import { useContext, useEffect, useEffectEvent } from 'react'
import { PageHeaderContext } from './PageHeaderContextValue.js'
export * from './PageHeaderContext.jsx'

export function usePageHeader() {
  return useContext(PageHeaderContext)
}

export function useSetPageHeader({
  title,
  icon,
  color,
  loading,
  totalCount,
  viewMode,
  onViewModeChange,
  hasGrid,
  onAdd,
  addLabel,
}) {
  const { setHeader, resetHeader } = useContext(PageHeaderContext)

  // Inline icons and handlers are recreated on every context render.
  const readActions = useEffectEvent(() => ({ icon, onViewModeChange, onAdd }))
  useEffect(() => {
    setHeader({ title, color, loading, totalCount, viewMode, hasGrid, addLabel, ...readActions() })
  }, [setHeader, title, color, loading, totalCount, viewMode, hasGrid, addLabel])

  useEffect(() => resetHeader, [resetHeader])
}
