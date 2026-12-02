import { formatDateTime, formatRelative } from '@/utils/format'

/** Đang online / lần cuối có mặt trên web. Không có dữ liệu → chưa từng mở web từ khi có tính năng này. */
export function OnlineStatus({ online, lastSeenAt }: { online?: boolean; lastSeenAt?: string | null }) {
  if (online)
    return (
      <span className="online-status is-online" title={lastSeenAt ? formatDateTime(lastSeenAt) : undefined}>
        <span className="online-dot" aria-hidden="true" />
        Đang online
      </span>
    )
  if (!lastSeenAt) return <span className="mo">Chưa ghi nhận</span>
  return (
    <span className="online-status" title={formatDateTime(lastSeenAt)}>
      <span className="online-dot" aria-hidden="true" />
      {formatRelative(lastSeenAt)}
    </span>
  )
}
