import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CalendarX, Download, ExternalLink, History, SearchX, UserRound } from 'lucide-react'
import { auditApi, AUDIT_EXPORT_LIMIT, errorMessage } from '@/api'
import { AuditEntry } from '@/components/history/AuditEntry'
import { changeToText } from '@/components/history/auditFormat'
import {
  actionLabel,
  ACTION_LABEL,
  ACTION_TONE,
  actorName,
  entityLink,
  ENTITY_LABEL,
  ENTITY_TYPES,
  fieldLabel,
  roleLabel,
} from '@/components/history/auditLabels'
import {
  Badge,
  Button,
  Card,
  DataTable,
  DateTimePicker,
  Drawer,
  EmptyHero,
  EntityCell,
  ErrorState,
  FilterBar,
  PageHeader,
  Pagination,
  ResultCount,
  SearchBox,
  Select,
  type Column,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { useDebounce } from '@/hooks/useDebounce'
import { queryKeys } from '@/lib/queryClient'
import type { AuditAction, AuditEntityType, AuditLog, AuditLogQuery } from '@/types'
import { formatDateTime, formatNumber, formatRelative } from '@/utils/format'
import { downloadCsv, toCsv } from '../waitlist/csv'
import '@/styles/history.css'

const ACTIONS = Object.keys(ACTION_LABEL) as AuditAction[]

/** Giờ máy "yyyy-MM-ddTHH:mm" → ISO; mốc cuối tính hết phút đã chọn */
const toIso = (v: string, endOfMinute = false) => {
  if (!v) return undefined
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return undefined
  if (endOfMinute) d.setSeconds(59, 999)
  return d.toISOString()
}

/** Tên các trường đã đổi, gọn trong một dòng */
function changedFields(log: AuditLog) {
  const names = [...new Set((log.changes ?? []).map((c) => fieldLabel(log.entityType, c.field)))]
  if (names.length === 0) return log.summary ?? '-'
  return names.length > 3 ? `${names.slice(0, 3).join(', ')} và ${names.length - 3} trường khác` : names.join(', ')
}

/** Lịch sử chỉnh sửa toàn hệ thống (chỉ admin). Đối tượng đã xoá vẫn tìm thấy ở đây. */
export function AuditLogsPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [actorId, setActorId] = useState('')
  // Người chọn từ một dòng lịch sử mà danh sách bộ lọc chưa kịp có
  const [extraActor, setExtraActor] = useState<{ id: string; name: string; email: string } | null>(null)
  const [entityType, setEntityType] = useState<AuditEntityType | ''>('')
  const [action, setAction] = useState<AuditAction | ''>('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [pageSize, setPageSize] = useState(20)
  const [viewing, setViewing] = useState<AuditLog | null>(null)
  const [exporting, setExporting] = useState(false)
  const debounced = useDebounce(search.trim(), 350)

  const rangeInvalid = Boolean(from && to && from > to)
  const filterKey = [debounced, actorId, entityType, action, from, to, pageSize].join('|')
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (p: number) => setPageState({ key: filterKey, page: p })

  const filter: Omit<AuditLogQuery, 'page' | 'pageSize'> = {
    search: debounced || undefined,
    actorId: actorId || undefined,
    entityType: entityType || undefined,
    action: action || undefined,
    from: toIso(from),
    to: toIso(to, true),
  }
  const query: AuditLogQuery = { ...filter, page, pageSize }
  const list = useQuery({
    queryKey: queryKeys.auditLogList(query),
    queryFn: ({ signal }) => auditApi.list(query, signal),
    placeholderData: keepPreviousData,
    enabled: !rangeInvalid,
  })
  const actorList = useQuery({ queryKey: queryKeys.auditActors, queryFn: auditApi.actors, staleTime: 5 * 60_000 })

  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (list.data && !list.isPlaceholderData && page > lastPage) setPage(lastPage)

  const filtered = Boolean(debounced || actorId || entityType || action || from || to)
  const reset = () => {
    setSearch('')
    setActorId('')
    setEntityType('')
    setAction('')
    setFrom('')
    setTo('')
  }

  const actors = actorList.data ?? []
  const actorOptions = [
    ...(extraActor && !actors.some((p) => p.id === extraActor.id) ? [{ value: extraActor.id, label: extraActor.name, description: extraActor.email }] : []),
    ...actors.map((p) => ({ value: p.id, label: p.fullName, description: p.email })),
  ]

  const exportCsv = async () => {
    setExporting(true)
    try {
      const { items, total: all } = await auditApi.listAll(filter)
      const csv = toCsv(
        ['Thời gian', 'Người thực hiện', 'Email', 'Vai trò', 'Hành động', 'Loại', 'Đối tượng', 'Mã đối tượng', 'Tóm tắt', 'Thay đổi', 'IP', 'Thiết bị'],
        items.map((l) => [
          formatDateTime(l.createdAt, ''),
          actorName(l),
          l.actor?.email,
          l.actor?.roleCode ? roleLabel(l.actor.roleCode) : '',
          actionLabel(l),
          ENTITY_LABEL[l.entityType] ?? l.entityType,
          l.entityLabel,
          l.entityId,
          l.summary,
          (l.changes ?? []).map((c) => changeToText(l.entityType, c)).join('\n'),
          l.ip,
          l.userAgent,
        ]),
      )
      downloadCsv(`lich-su-chinh-sua-${new Date().toISOString().slice(0, 10)}.csv`, csv)
      if (all > items.length) toast.error(`Chỉ xuất ${formatNumber(AUDIT_EXPORT_LIMIT)} dòng mới nhất trên ${formatNumber(all)} dòng. Thu hẹp khoảng thời gian để xuất đủ.`)
      else toast.success(`Đã xuất ${formatNumber(items.length)} dòng`)
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const columns: Column<AuditLog>[] = [
    {
      key: 'time',
      header: 'Thời gian',
      className: 'nowrap',
      render: (l) => (
        <span title={formatRelative(l.createdAt)}>
          {formatDateTime(l.createdAt)}
          <span className="entity-sub">{formatRelative(l.createdAt)}</span>
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Người thực hiện',
      skeleton: 'entity',
      render: (l) => (
        <EntityCell avatarName={actorName(l)} title={actorName(l)} subtitle={l.actor?.roleCode ? roleLabel(l.actor.roleCode) : 'Tự động'} compact />
      ),
    },
    {
      key: 'action',
      header: 'Hành động',
      skeleton: 'badge',
      render: (l) => <Badge tone={ACTION_TONE[l.action] ?? 'gray'}>{actionLabel(l)}</Badge>,
    },
    {
      key: 'entity',
      header: 'Đối tượng',
      main: true,
      render: (l) => (
        <span>
          <span className="entity-title">{l.entityLabel || l.entityId}</span>
          <span className="entity-sub">{ENTITY_LABEL[l.entityType] ?? l.entityType}</span>
        </span>
      ),
    },
    { key: 'changes', header: 'Thay đổi', hideOnMobile: true, className: 'col-desc', render: (l) => <span className="audit-fields">{changedFields(l)}</span> },
  ]

  const viewingLink = viewing && viewing.action !== 'delete' ? entityLink(viewing.entityType, viewing.entityId) : null
  const viewingActor = viewing?.actor?.id ? { id: viewing.actor.id, name: actorName(viewing), email: viewing.actor.email ?? '' } : null

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Hệ thống' }]}
        title="Lịch sử chỉnh sửa"
        subtitle="Ai đã tạo, sửa, xoá gì và vào lúc nào. Lịch sử chỉ ghi thêm, không sửa hay xoá được; đối tượng đã xoá vẫn tra cứu được ở đây."
        actions={
          <Button icon={Download} onClick={exportCsv} loading={exporting} disabled={total === 0 || rangeInvalid}>
            Xuất CSV
          </Button>
        }
      />

      <Card>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm đối tượng, người thực hiện, nội dung" />
          <Select
            variant="chip"
            searchable
            value={actorId}
            onChange={setActorId}
            placeholder={actorList.isPending ? 'Đang tải người thực hiện' : 'Mọi người thực hiện'}
            aria-label="Người thực hiện"
            options={actorOptions}
          />
          <Select
            variant="chip"
            value={entityType}
            onChange={(v) => setEntityType(v as AuditEntityType | '')}
            placeholder="Mọi loại"
            aria-label="Loại đối tượng"
            options={ENTITY_TYPES.map((t) => ({ value: t, label: ENTITY_LABEL[t] }))}
          />
          <Select
            variant="chip"
            value={action}
            onChange={(v) => setAction(v as AuditAction | '')}
            placeholder="Mọi hành động"
            aria-label="Hành động"
            options={ACTIONS.map((a) => ({ value: a, label: ACTION_LABEL[a] }))}
          />
          <div className="audit-dates">
            <DateTimePicker value={from} onChange={setFrom} placeholder="Từ ngày" aria-label="Từ ngày" clearable invalid={rangeInvalid} />
            <DateTimePicker value={to} onChange={setTo} placeholder="Đến ngày" aria-label="Đến ngày" clearable defaultTime="23:59" invalid={rangeInvalid} />
          </div>
          {list.data && !rangeInvalid && <ResultCount>{`${formatNumber(total)} dòng`}</ResultCount>}
        </FilterBar>

        {rangeInvalid ? (
          <EmptyHero
            icon={CalendarX}
            tone="yellow"
            title="Khoảng thời gian không hợp lệ"
            message="Từ ngày phải trước Đến ngày."
            actions={
              <Button
                onClick={() => {
                  setFrom('')
                  setTo('')
                }}
              >
                Xoá khoảng thời gian
              </Button>
            }
          />
        ) : list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          filtered ? (
            <EmptyHero icon={SearchX} tone="gray" title="Không có lịch sử phù hợp" message="Thử từ khoá hoặc bộ lọc khác." actions={<Button onClick={reset}>Xoá bộ lọc</Button>} />
          ) : (
            <EmptyHero icon={History} title="Chưa có lịch sử" message="Mọi thay đổi trên trang quản trị từ nay về sau sẽ được ghi lại ở đây." />
          )
        ) : (
          <>
            <DataTable columns={columns} rows={rows} rowKey={(l) => l.id} loading={list.isFetching} onRowClick={setViewing} />
            {total > 0 && <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />}
          </>
        )}
      </Card>

      {viewing && (
        <Drawer
          open
          size="lg"
          title={viewing.entityLabel || viewing.entityId}
          subtitle={ENTITY_LABEL[viewing.entityType] ?? viewing.entityType}
          onClose={() => setViewing(null)}
          footer={
            <>
              {viewingActor && viewingActor.id !== actorId && (
                <Button
                  icon={UserRound}
                  onClick={() => {
                    setExtraActor(viewingActor)
                    setActorId(viewingActor.id)
                    setViewing(null)
                  }}
                >
                  Chỉ xem người này
                </Button>
              )}
              {viewingLink ? (
                <Button variant="primary" icon={ExternalLink} onClick={() => navigate(viewingLink)}>
                  Mở đối tượng
                </Button>
              ) : (
                viewing.action === 'delete' && <span className="mo">Đối tượng đã bị xoá</span>
              )}
            </>
          }
        >
          <AuditEntry key={viewing.id} log={viewing} showEntity expanded />
        </Drawer>
      )}
    </>
  )
}
