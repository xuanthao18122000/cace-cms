import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, FolderTree, FolderOpen, Plus, SearchX, Trash2 } from 'lucide-react'
import { errorMessage } from '@/api'
import { materialApi, materialCategoryApi, materialKeys } from '@/api/http/materials'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyHero,
  ErrorState,
  FilterBar,
  Icon,
  IconButton,
  PageHeader,
  Pagination,
  ResultCount,
  RowActions,
  SearchBox,
  Select,
  type Column,
} from '@/components/ui'
import { config } from '@/config'
import { useToast } from '@/contexts/toast'
import { useDebounce } from '@/hooks/useDebounce'
import type { AdminMaterial, MaterialAccess, MaterialKind, MaterialListQuery, MaterialStatus } from '@/types/library'
import { formatDate, formatDateTime, formatNumber } from '@/utils/format'
import { FeaturedStar } from '../cases/caseBits'
import {
  ACCESS_OPTIONS,
  KIND_ICON,
  KIND_LABEL,
  KIND_OPTIONS,
  MATERIAL_CATEGORIES_PATH,
  MATERIALS_PATH,
  materialWebUrl,
  STATUS_OPTIONS,
} from './materialLabels'
import { AccessBadge, MaterialStatusBadge } from './materialBits'

/** Kho tài liệu: tìm, lọc theo trạng thái / dạng / quyền xem / danh mục */
export function MaterialsPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<MaterialStatus | ''>('')
  const [kind, setKind] = useState<MaterialKind | ''>('')
  const [access, setAccess] = useState<MaterialAccess | ''>('')
  const [category, setCategory] = useState('')
  const [pageSize, setPageSize] = useState(20)
  const debouncedSearch = useDebounce(search.trim(), 350)

  // Đổi bộ lọc thì về trang 1
  const filterKey = `${debouncedSearch}|${status}|${kind}|${access}|${category}|${pageSize}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (p: number) => setPageState({ key: filterKey, page: p })

  const query: MaterialListQuery = { page, pageSize, search: debouncedSearch, status, kind, access, category }
  const list = useQuery({
    queryKey: materialKeys.list(query),
    queryFn: ({ signal }) => materialApi.list(query, signal),
    placeholderData: keepPreviousData,
  })
  const categories = useQuery({ queryKey: materialKeys.categories, queryFn: materialCategoryApi.list })
  const [deleting, setDeleting] = useState<AdminMaterial | null>(null)

  const remove = useMutation({
    mutationFn: (m: AdminMaterial) => materialApi.remove(m.id),
    onSuccess: (_, m) => {
      queryClient.invalidateQueries({ queryKey: materialKeys.all })
      queryClient.invalidateQueries({ queryKey: materialKeys.categories })
      setDeleting(null)
      toast.success(`Đã xoá ${m.title}`)
    },
    onError: (err) => {
      setDeleting(null)
      toast.error(errorMessage(err))
    },
  })

  const filtered = Boolean(debouncedSearch || status || kind || access || category)
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (list.data && !list.isPlaceholderData && page > lastPage) setPage(lastPage)

  const categoryOptions = (categories.data ?? []).map((c) => ({ value: c.id, label: c.name, description: c.isActive ? undefined : 'Đang ẩn' }))

  const columns: Column<AdminMaterial>[] = [
    {
      key: 'material',
      header: 'Tài liệu',
      main: true,
      skeleton: 'entity',
      render: (m) => (
        <div className="case-cell">
          <span className="case-thumb" aria-hidden="true">
            {m.coverUrl ? <img src={m.coverUrl} alt="" loading="lazy" /> : <Icon icon={KIND_ICON[m.kind]} />}
          </span>
          <div className="min-w-0">
            <div className="entity-title case-title">{m.title}</div>
            <div className="entity-sub mono">{m.slug}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'kind',
      header: 'Dạng',
      skeleton: 'badge',
      render: (m) => (
        <Badge tone="blue" noDot>
          {KIND_LABEL[m.kind]}
        </Badge>
      ),
    },
    { key: 'category', header: 'Danh mục', hideOnMobile: true, render: (m) => m.category?.name ?? <span className="mo">-</span> },
    { key: 'access', header: 'Quyền xem', skeleton: 'badge', render: (m) => <AccessBadge access={m.access} /> },
    { key: 'status', header: 'Trạng thái', skeleton: 'badge', render: (m) => <MaterialStatusBadge status={m.status} /> },
    { key: 'featured', header: <span className="sr-only">Nổi bật</span>, skeleton: 'none', render: (m) => <FeaturedStar featured={m.isFeatured} /> },
    { key: 'views', header: 'Lượt xem', hideOnMobile: true, className: 'is-num', render: (m) => <span className="num">{formatNumber(m.viewCount)}</span> },
    {
      key: 'updated',
      header: 'Cập nhật',
      hideOnMobile: true,
      className: 'nowrap',
      render: (m) => <span title={formatDateTime(m.updatedAt)}>{formatDate(m.updatedAt)}</span>,
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'actions',
      skeleton: 'none',
      render: (m) => (
        <RowActions>
          {m.status === 'published' && (
            <IconButton
              icon={ExternalLink}
              label="Xem trên web"
              onClick={() => window.open(materialWebUrl(config.webUrl, m.slug), '_blank', 'noopener,noreferrer')}
            />
          )}
          <IconButton icon={Trash2} label={`Xoá ${m.title}`} danger onClick={() => setDeleting(m)} />
        </RowActions>
      ),
    },
  ]

  const resetFilters = () => {
    setSearch('')
    setStatus('')
    setKind('')
    setAccess('')
    setCategory('')
  }

  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => navigate(`${MATERIALS_PATH}/new`)}>
      Thêm tài liệu
    </Button>
  )

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }]}
        title="Kho tài liệu"
        subtitle="PDF, video, bài viết và liên kết cho người học. Tài liệu trả phí chỉ mở với gói có quyền xem case Premium."
        actions={
          <>
            <Button icon={FolderTree} onClick={() => navigate(MATERIAL_CATEGORIES_PATH)}>
              Danh mục
            </Button>
            {addButton}
          </>
        }
      />

      <Card>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm tiêu đề, tóm tắt" />
          <Select variant="chip" value={status} onChange={(v) => setStatus(v as MaterialStatus | '')} placeholder="Mọi trạng thái" aria-label="Lọc theo trạng thái" options={STATUS_OPTIONS} />
          <Select variant="chip" value={kind} onChange={(v) => setKind(v as MaterialKind | '')} placeholder="Mọi dạng" aria-label="Lọc theo dạng tài liệu" options={KIND_OPTIONS} />
          <Select variant="chip" value={access} onChange={(v) => setAccess(v as MaterialAccess | '')} placeholder="Free và trả phí" aria-label="Lọc theo quyền xem" options={ACCESS_OPTIONS} />
          <Select variant="chip" value={category} onChange={setCategory} placeholder="Mọi danh mục" aria-label="Lọc theo danh mục" options={categoryOptions} />
          {list.data && <ResultCount>{`${formatNumber(total)} tài liệu`}</ResultCount>}
        </FilterBar>

        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          filtered ? (
            <EmptyHero
              icon={SearchX}
              tone="gray"
              title="Không có tài liệu phù hợp"
              message="Thử từ khoá khác hoặc bỏ bớt bộ lọc."
              actions={<Button onClick={resetFilters}>Xoá bộ lọc</Button>}
            />
          ) : (
            <EmptyHero icon={FolderOpen} title="Chưa có tài liệu" message="Thêm tài liệu đầu tiên cho Kho tài liệu CACE." actions={addButton} />
          )
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              rowKey={(m) => m.id}
              loading={list.isFetching}
              onRowClick={(m) => navigate(`${MATERIALS_PATH}/${m.id}`)}
              isRowDimmed={(m) => m.status === 'draft'}
            />
            {total > 0 && <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={deleting !== null}
        title="Xoá tài liệu?"
        message={
          <>
            Xoá <b>{deleting?.title}</b> khỏi Kho tài liệu. Thao tác này không hoàn tác được.
          </>
        }
        confirmLabel="Xoá"
        danger
        busy={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  )
}
