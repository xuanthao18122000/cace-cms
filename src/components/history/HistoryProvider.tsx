import { useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Drawer } from '@/components/ui'
import { ENTITY_LABEL } from './auditLabels'
import { HistoryContext, type HistoryDrawerApi, type HistoryTarget } from './historyContext'
import { HistoryPanel } from './HistoryPanel'
import '@/styles/history.css'

/**
 * Một ngăn kéo lịch sử dùng chung cho cả trang quản trị. Mở từ PageHeader, menu dòng hay chân drawer khác đều được:
 * ngăn kéo vẽ ở đây nên không bị gỡ theo menu / drawer gọi nó và luôn nằm trên cùng (xem history.css).
 */
export function HistoryProvider() {
  const { pathname } = useLocation()
  const [state, setState] = useState<{ target: HistoryTarget; pathname: string } | null>(null)
  // Chuyển trang thì đóng
  const target = state && state.pathname === pathname ? state.target : null
  const api = useMemo<HistoryDrawerApi>(() => ({ open: (t) => setState({ target: t, pathname }) }), [pathname])

  return (
    <HistoryContext.Provider value={api}>
      <Outlet />
      {target && (
        <Drawer
          open
          size="lg"
          title="Lịch sử chỉnh sửa"
          subtitle={[ENTITY_LABEL[target.entityType], target.label].filter(Boolean).join(' · ')}
          onClose={() => setState(null)}
        >
          {/* Nhận focus khi mở, để Tab không rơi về drawer bên dưới */}
          <div data-autofocus tabIndex={-1} className="history-focus">
            <HistoryPanel key={`${target.entityType}:${target.entityId ?? ''}`} entityType={target.entityType} entityId={target.entityId} />
          </div>
        </Drawer>
      )}
    </HistoryContext.Provider>
  )
}
