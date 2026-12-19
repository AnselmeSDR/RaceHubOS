import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2, RotateCcw } from 'lucide-react'
import { LayoutGridIcon, ListIcon } from 'lucide-react'
import { DataTable, createSelectColumn } from '@/components/ui/data-table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useSetPageHeader } from '@/context/PageHeaderContext'
import ExportButton from './ExportButton'
import { withViewTransition } from '@/lib/viewTransition'

const API_URL = import.meta.env.VITE_API_URL || ''

export function ListPage({
  title,
  icon,
  color = 'primary',
  data = [],
  columns: userColumns,
  preferenceKey,
  loading,
  searchPlaceholder,
  addLabel,
  onAdd,
  onRowClick,
  deleteEndpoint,
  exportEndpoint,
  onDeleted,
  options,
  rowClassName,
  emptyTitle,
  emptyMessage,
  hasActiveFilters = false,
  totalCount,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
  onSortChange,
  renderGrid,
  toolbar,
  children,
}) {
  const { t } = useTranslation('common')
  const [selectedIds, setSelectedIds] = useState([])
  const clearSelectionRef = useRef(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [initialPrefs, setInitialPrefs] = useState(null)
  const [prefsLoaded, setPrefsLoaded] = useState(!preferenceKey)
  const hasGrid = Boolean(renderGrid)
  const [viewMode, setViewMode] = useState(hasGrid ? 'grid' : 'list')

  const columns = [createSelectColumn(t), ...userColumns]

  // Load prefs in parallel with data
  useEffect(() => {
    if (!preferenceKey) return
    Promise.all([
      fetch(`${API_URL}/api/preferences/columns:${preferenceKey}`).then((r) => r.json()),
      fetch(`${API_URL}/api/preferences/order:${preferenceKey}`).then((r) => r.json()),
      fetch(`${API_URL}/api/preferences/viewMode:${preferenceKey}`).then((r) => r.json()),
      fetch(`${API_URL}/api/preferences/viewMode:default`).then((r) => r.json()),
    ])
      .then(([visData, orderData, viewData, defaultViewData]) => {
        setInitialPrefs({
          columnVisibility: visData.success && visData.data ? visData.data : {},
          columnOrder: orderData.success && orderData.data ? orderData.data : [],
        })
        if (viewData.success && viewData.data) setViewMode(viewData.data)
        else if (hasGrid && defaultViewData.success && defaultViewData.data) setViewMode(defaultViewData.data)
      })
      .catch(() => {
        setInitialPrefs({ columnVisibility: {}, columnOrder: [] })
      })
      .finally(() => setPrefsLoaded(true))
  }, [preferenceKey, hasGrid])

  function handleViewModeChange(mode) {
    // The pictures glide from their place in one view to their place in the other
    withViewTransition(() => setViewMode(mode))
    if (preferenceKey) {
      fetch(`${API_URL}/api/preferences/viewMode:${preferenceKey}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: mode }),
      }).catch(() => {})
    }
  }

  useSetPageHeader({
    title,
    icon,
    color,
    loading,
    totalCount: totalCount ?? data.length,
    viewMode,
    onViewModeChange: handleViewModeChange,
    hasGrid,
    onAdd,
    addLabel,
  })

  const isShowingDeleted = options?.some((o) => o.key === 'deleted' && o.checked)

  function clearSelection() {
    setSelectedIds([])
    clearSelectionRef.current?.()
  }

  async function confirmDelete() {
    if (!deleteEndpoint) return
    try {
      await Promise.all(selectedIds.map((id) => fetch(`${API_URL}${deleteEndpoint}/${id}`, { method: 'DELETE' })))
      clearSelection()
      onDeleted?.()
    } catch (error) {
      console.error('Failed to delete:', error)
    } finally {
      setShowDeleteConfirm(false)
    }
  }

  async function handleRestore() {
    if (!deleteEndpoint) return
    try {
      await Promise.all(
        selectedIds.map((id) => fetch(`${API_URL}${deleteEndpoint}/${id}/restore`, { method: 'PATCH' }))
      )
      clearSelection()
      onDeleted?.()
    } catch (error) {
      console.error('Failed to restore:', error)
    }
  }

  return (
    <div className="p-4 space-y-4">
      {toolbar}
      {loading || !prefsLoaded ? (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="divide-y divide-border">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="h-4 w-4 rounded" />
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-20" />
              </div>
            ))}
          </div>
        </div>
      ) : data.length === 0 && !hasActiveFilters ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <div className="text-muted-foreground mb-3 [&_svg]:w-12 [&_svg]:h-12 [&_svg]:mx-auto">{icon}</div>
          <p className="text-lg font-medium text-foreground">{emptyTitle || t('emptyState.title')}</p>
          <p className="text-sm text-muted-foreground mt-1">{emptyMessage}</p>
          {onAdd && (
            <Button onClick={onAdd} className={`mt-4 bg-${color}-500 hover:bg-${color}-600 text-white`}>
              {addLabel}
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' && renderGrid ? (
        renderGrid(data)
      ) : (
        <DataTable
          columns={columns}
          data={data}
          clearSelectionRef={clearSelectionRef}
          preferenceKey={preferenceKey}
          initialPrefs={initialPrefs}
          searchPlaceholder={searchPlaceholder}
          onRowClick={onRowClick}
          rowClassName={rowClassName}
          emptyMessage={t('noResultsFound')}
          options={options}
          onSelectionChange={(rows) => setSelectedIds(rows.map((r) => r.original.id))}
          hasMore={hasMore}
          loadingMore={loadingMore}
          onLoadMore={onLoadMore}
          onSortChange={onSortChange}
          renderActions={
            deleteEndpoint || exportEndpoint
              ? () => (
                  <>
                    {exportEndpoint && (
                      <ExportButton
                        url={`${exportEndpoint}?ids=${selectedIds.join(',')}`}
                        label={t('exportSelection', { count: selectedIds.length })}
                      />
                    )}
                    {isShowingDeleted && (
                      <Button variant="outline" size="sm" onClick={handleRestore}>
                        <RotateCcw className="w-4 h-4" />
                        {t('restore')}
                      </Button>
                    )}
                    {deleteEndpoint && (
                      <Button variant="destructive" size="sm" onClick={() => setShowDeleteConfirm(true)}>
                        <Trash2 className="w-4 h-4" />
                        {isShowingDeleted ? t('deletePermanently') : t('delete')}
                      </Button>
                    )}
                  </>
                )
              : undefined
          }
        />
      )}

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/50" onClick={() => setShowDeleteConfirm(false)} />
          <div className="relative z-50 bg-popover rounded-xl p-4 shadow-lg w-full max-w-sm mx-4 space-y-4 ring-1 ring-foreground/10">
            <div>
              <h3 className="font-medium">
                {isShowingDeleted ? t('deleteConfirm.titlePermanent') : t('deleteConfirm.title')}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {isShowingDeleted
                  ? t('deleteConfirm.messagePermanent', { count: selectedIds.length })
                  : t('deleteConfirm.message', { count: selectedIds.length })}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowDeleteConfirm(false)}>
                {t('cancel')}
              </Button>
              <Button variant="destructive" size="sm" onClick={confirmDelete}>
                {isShowingDeleted ? t('deletePermanently') : t('delete')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {children}
    </div>
  )
}
