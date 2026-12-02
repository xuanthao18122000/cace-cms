import { useInfiniteQuery } from '@tanstack/react-query'
import { History } from 'lucide-react'
import { auditApi } from '@/api'
import { Button, EmptyHero, ErrorState, Loading } from '@/components/ui'
import { queryKeys } from '@/lib/queryClient'
import type { AuditEntityType } from '@/types'
import { formatNumber } from '@/utils/format'
import { AuditEntry } from './AuditEntry'
import '@/styles/history.css'

const PAGE_SIZE = 20

/** Dòng thời gian thay đổi của một đối tượng (hoặc của cả loại khi bỏ entityId), mới nhất ở trên */
export function HistoryPanel({ entityType, entityId }: { entityType: AuditEntityType; entityId?: string }) {
  const query = useInfiniteQuery({
    queryKey: queryKeys.entityHistory(entityType, entityId ?? ''),
    queryFn: ({ pageParam, signal }) => auditApi.list({ page: pageParam, pageSize: PAGE_SIZE, entityType, entityId }, signal),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.items.length > 0 && pages.length * PAGE_SIZE < last.total ? pages.length + 1 : undefined),
  })

  if (query.isPending) return <Loading label="Đang tải lịch sử" />
  if (query.isError && !query.data) return <ErrorState error={query.error} title="Không tải được lịch sử" onRetry={() => query.refetch()} />

  const pages = query.data?.pages ?? []
  // Có dòng mới chen vào giữa hai lần tải thì trang sau lặp lại dòng cuối của trang trước
  const logs = [...new Map(pages.flatMap((p) => p.items).map((l) => [l.id, l])).values()]
  const total = pages.at(-1)?.total ?? 0

  if (logs.length === 0)
    return <EmptyHero icon={History} tone="gray" title="Chưa có lịch sử" message="Mọi thay đổi từ nay về sau sẽ được ghi lại ở đây: ai sửa, lúc nào, sửa gì." />

  return (
    <>
      <ol className="history-timeline">
        {logs.map((log) => (
          <li key={log.id}>
            <AuditEntry log={log} showEntity={!entityId} />
          </li>
        ))}
      </ol>
      <div className="history-more">
        {query.isFetchNextPageError && <div className="field-error">Không tải được các dòng cũ hơn, thử lại.</div>}
        {query.hasNextPage ? (
          <Button loading={query.isFetchingNextPage} onClick={() => query.fetchNextPage()}>
            {`Xem thêm (${formatNumber(Math.max(0, total - logs.length))} dòng cũ hơn)`}
          </Button>
        ) : (
          <span className="mo">Đã hiện hết lịch sử</span>
        )}
      </div>
    </>
  )
}
