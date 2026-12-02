import { useState } from 'react'
import { Bot } from 'lucide-react'
import { Avatar, Badge, IconTile, LinkButton } from '@/components/ui'
import type { AuditLog } from '@/types'
import { formatDateTime, formatRelative } from '@/utils/format'
import { AuditChanges } from './AuditChanges'
import { actionLabel, ACTION_TONE, actorName, ENTITY_LABEL, roleLabel } from './auditLabels'
import { describeUserAgent } from './auditFormat'

/** Một dòng lịch sử: ai, vai gì, lúc nào, làm gì, từng trường trước → sau */
export function AuditEntry({ log, showEntity, expanded }: { log: AuditLog; showEntity?: boolean; expanded?: boolean }) {
  const [technical, setTechnical] = useState(false)
  const name = actorName(log)
  const role = log.actor?.roleCode ? roleLabel(log.actor.roleCode) : null
  return (
    <article className="history-entry">
      <header className="history-head">
        {log.actor?.id || log.actor?.fullName ? <Avatar name={name} size="sm" /> : <IconTile icon={Bot} tone="gray" size="sm" />}
        <div className="min-w-0 grow">
          <div className="history-who">
            <b>{name}</b>
            {role && (
              <Badge tone="mute" noDot>
                {role}
              </Badge>
            )}
            <Badge tone={ACTION_TONE[log.action] ?? 'gray'}>{actionLabel(log)}</Badge>
          </div>
          <div className="history-meta">
            <time dateTime={log.createdAt}>{formatDateTime(log.createdAt)}</time>
            <span>{formatRelative(log.createdAt)}</span>
            {log.actor?.email && log.actor.email !== name && <span className="history-email">{log.actor.email}</span>}
          </div>
        </div>
      </header>
      {showEntity && (
        <div className="history-entity">
          {ENTITY_LABEL[log.entityType] ?? log.entityType}: <b>{log.entityLabel || log.entityId}</b>
        </div>
      )}
      {log.summary && <p className="history-summary">{log.summary}</p>}
      <AuditChanges log={log} expanded={expanded} />
      <LinkButton className="history-tech-toggle" aria-expanded={technical} onClick={() => setTechnical(!technical)}>
        {technical ? 'Ẩn chi tiết kỹ thuật' : 'Chi tiết kỹ thuật'}
      </LinkButton>
      {technical && (
        <dl className="history-tech">
          <div>
            <dt>Địa chỉ IP</dt>
            <dd>{log.ip ?? 'Không ghi nhận'}</dd>
          </div>
          <div>
            <dt>Thiết bị</dt>
            <dd title={log.userAgent ?? undefined}>{describeUserAgent(log.userAgent)}</dd>
          </div>
          {log.event && (
            <div>
              <dt>Mã thao tác</dt>
              <dd className="mono">{log.event}</dd>
            </div>
          )}
          <div>
            <dt>Mã đối tượng</dt>
            <dd className="mono">{log.entityId}</dd>
          </div>
          {log.requestId && (
            <div>
              <dt>Mã yêu cầu</dt>
              <dd className="mono">{log.requestId}</dd>
            </div>
          )}
        </dl>
      )}
    </article>
  )
}
