import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Icon, LinkButton } from '@/components/ui'
import type { AuditChange, AuditEntityType, AuditLog } from '@/types'
import { diffList, diffText, formatValue, isEmptyValue, SECRET } from './auditFormat'
import { fieldLabel } from './auditLabels'

/** Số trường hiện sẵn; bản ghi tạo mới thường có rất nhiều trường */
const VISIBLE_FIELDS = 6
const LONG_TEXT = 260

/** Bảng thay đổi từng trường của một dòng lịch sử */
export function AuditChanges({ log, expanded }: { log: AuditLog; expanded?: boolean }) {
  const [all, setAll] = useState(Boolean(expanded))
  const changes = (log.changes ?? []).filter((c) => !(isEmptyValue(c.from) && isEmptyValue(c.to)))
  if (changes.length === 0) return log.summary ? null : <p className="history-none">Không có trường nào thay đổi.</p>
  const shown = all ? changes : changes.slice(0, VISIBLE_FIELDS)
  return (
    <div className="history-changes">
      {shown.map((c, i) => (
        <ChangeRow key={`${c.field}-${i}`} change={c} entityType={log.entityType} action={log.action} />
      ))}
      {changes.length > VISIBLE_FIELDS && (
        <LinkButton onClick={() => setAll(!all)}>{all ? 'Thu gọn' : `Xem thêm ${changes.length - VISIBLE_FIELDS} trường`}</LinkButton>
      )}
    </div>
  )
}

function ChangeRow({ change, entityType, action }: { change: AuditChange; entityType: AuditEntityType; action: AuditLog['action'] }) {
  const [open, setOpen] = useState(false)
  const { field, from, to } = change
  const list = diffList(entityType, field, from, to)
  const before = formatValue(entityType, field, from)
  const after = formatValue(entityType, field, to)
  const long = before.length > LONG_TEXT || after.length > LONG_TEXT
  // Tạo mới chỉ có "sau", xoá chỉ có "trước"
  const hasBefore = !(action === 'create' && isEmptyValue(from))
  const hasAfter = !(action === 'delete' && isEmptyValue(to))
  const secret = before === SECRET || after === SECRET
  const parts = hasBefore && hasAfter && before && after && !secret ? diffText(before, after) : null

  return (
    <div className="history-change">
      <div className="history-field">{fieldLabel(entityType, field)}</div>
      {list ? (
        <div className="history-chips">
          {list.removed.map((v, i) => (
            <del key={`r${i}-${v}`}>{v}</del>
          ))}
          {list.added.map((v, i) => (
            <ins key={`a${i}-${v}`}>{v}</ins>
          ))}
          {list.kept.map((v, i) => (
            <span key={`k${i}-${v}`}>{v}</span>
          ))}
          {list.reordered && <em className="mo">Đổi thứ tự</em>}
        </div>
      ) : (
        <div className="history-diff">
          {hasBefore && (
            <div className={`history-value removed${long && !open ? ' clamp' : ''}`}>
              <span className="sr-only">Trước: </span>
              {!before ? (
                <em>Trống</em>
              ) : parts ? (
                <>
                  {parts.head}
                  <del>{parts.from}</del>
                  {parts.tail}
                </>
              ) : (
                before
              )}
            </div>
          )}
          {hasBefore && hasAfter && <Icon icon={ArrowRight} className="history-arrow" />}
          {hasAfter && (
            <div className={`history-value added${long && !open ? ' clamp' : ''}`}>
              <span className="sr-only">Sau: </span>
              {!after ? (
                <em>Trống</em>
              ) : parts ? (
                <>
                  {parts.head}
                  <ins>{parts.to}</ins>
                  {parts.tail}
                </>
              ) : (
                after
              )}
            </div>
          )}
        </div>
      )}
      <div className="history-change-foot">
        {!list && long && <LinkButton onClick={() => setOpen(!open)}>{open ? 'Thu gọn' : 'Xem toàn bộ'}</LinkButton>}
        {change.truncated && <span className="mo">Nội dung dài đã được cắt khi ghi lịch sử</span>}
      </div>
    </div>
  )
}
