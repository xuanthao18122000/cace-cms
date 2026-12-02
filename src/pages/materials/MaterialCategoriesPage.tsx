import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react'
import { errorMessage } from '@/api'
import { materialCategoryApi, materialKeys } from '@/api/http/materials'
import {
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyHero,
  ErrorState,
  IconButton,
  PageHeader,
  RowActions,
  Switch,
  Tooltip,
  type Column,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import type { MaterialCategory } from '@/types/library'
import { formatNumber } from '@/utils/format'
import { MaterialCategoryDrawer } from './MaterialCategoryDrawer'
import { MATERIALS_PATH } from './materialLabels'

/** Danh mục của Kho tài liệu: danh sách đơn giản + ngăn kéo thêm / sửa */
export function MaterialCategoriesPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey: materialKeys.categories, queryFn: materialCategoryApi.list })
  const rows = list.data ?? []

  // undefined: đóng; null: thêm mới
  const [editing, setEditing] = useState<MaterialCategory | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<MaterialCategory | null>(null)

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: materialKeys.categories })
    queryClient.invalidateQueries({ queryKey: materialKeys.all })
  }

  const toggle = useMutation({
    mutationFn: (c: MaterialCategory) => materialCategoryApi.update(c.id, { isActive: !c.isActive }),
    onSuccess: (saved) => {
      invalidate()
      toast.success(saved.isActive ? `Đã bật ${saved.name}` : `Đã ẩn ${saved.name} khỏi web`)
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const remove = useMutation({
    mutationFn: (c: MaterialCategory) => materialCategoryApi.remove(c.id),
    onSuccess: (_, c) => {
      invalidate()
      setDeleting(null)
      toast.success(`Đã xoá ${c.name}`)
    },
    onError: (err) => {
      setDeleting(null)
      toast.error(errorMessage(err))
    },
  })

  const columns: Column<MaterialCategory>[] = [
    {
      key: 'name',
      header: 'Tên',
      main: true,
      render: (c) => (
        <span>
          <span className="entity-title">{c.name}</span>
          <span className="entity-sub">EN: {c.nameEn || 'chưa có'}</span>
        </span>
      ),
    },
    { key: 'slug', header: 'Đường dẫn', hideOnMobile: true, render: (c) => <span className="code-tag">{c.slug}</span> },
    { key: 'sort', header: 'Thứ tự', hideOnMobile: true, className: 'is-num', render: (c) => <span className="num">{c.sortOrder}</span> },
    {
      key: 'active',
      header: 'Đang dùng',
      skeleton: 'badge',
      render: (c) => (
        <RowActions>
          <Switch
            checked={c.isActive}
            onChange={() => toggle.mutate(c)}
            disabled={toggle.isPending && toggle.variables?.id === c.id}
            aria-label={c.isActive ? `Ẩn ${c.name}` : `Bật ${c.name}`}
          />
        </RowActions>
      ),
    },
    { key: 'count', header: 'Số tài liệu', className: 'is-num', render: (c) => <b className="num">{formatNumber(c.materialCount)}</b> },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'actions',
      skeleton: 'none',
      render: (c) => {
        const blocker = c.materialCount > 0 ? `Còn ${formatNumber(c.materialCount)} tài liệu trong danh mục này` : null
        return (
          <RowActions>
            <IconButton icon={Pencil} label={`Sửa ${c.name}`} onClick={() => setEditing(c)} />
            <Tooltip text={blocker}>
              <IconButton icon={Trash2} label={blocker ?? `Xoá ${c.name}`} danger disabled={Boolean(blocker)} onClick={() => setDeleting(c)} />
            </Tooltip>
          </RowActions>
        )
      },
    },
  ]

  const nextSortOrder = rows.length ? Math.max(...rows.map((c) => c.sortOrder)) + 1 : 0
  const addButton = (
    <Button variant="primary" icon={Plus} onClick={() => setEditing(null)}>
      Thêm danh mục
    </Button>
  )

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }, { label: 'Kho tài liệu', to: MATERIALS_PATH }]}
        title="Danh mục tài liệu"
        subtitle="Các tab phân loại tài liệu trên trang Kho tài liệu của web"
        actions={
          <>
            <Button icon={ArrowLeft} onClick={() => navigate(MATERIALS_PATH)}>
              Về Kho tài liệu
            </Button>
            {addButton}
          </>
        }
      />

      <Card>
        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          <EmptyHero icon={FolderTree} title="Chưa có danh mục" message="Thêm danh mục để người học lọc tài liệu theo chủ đề." actions={addButton} />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(c) => c.id}
            loading={list.isFetching}
            skeletonRows={4}
            onRowClick={(c) => setEditing(c)}
            isRowDimmed={(c) => !c.isActive}
          />
        )}
      </Card>

      <MaterialCategoryDrawer
        open={editing !== undefined}
        category={editing ?? null}
        nextSortOrder={nextSortOrder}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          invalidate()
          setEditing(undefined)
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Xoá danh mục?"
        message={
          <>
            Xoá <b>{deleting?.name}</b> khỏi Kho tài liệu. Thao tác này không hoàn tác được.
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
