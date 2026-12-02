import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Lock, MessageSquareQuote, Pencil, Plus, Trash2, UserRound } from 'lucide-react'
import { errorMessage, homeApi, type HomeMentor, type HomeReview, type HomeSection } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import {
  Avatar,
  Badge,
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
  type Column,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import { MentorDrawer, ReviewDrawer } from './HomeItemDrawers'

const TABS = [
  { key: 'sections', label: 'Section' },
  { key: 'mentors', label: 'Mentor' },
  { key: 'reviews', label: 'Đánh giá học viên' },
] as const
type TabKey = (typeof TABS)[number]['key']

/**
 * Trang Home là trang hệ thống: không xoá section, chỉ bật / tắt và đổi thứ tự.
 * Section Mentor và Đánh giá lấy danh sách quản lý ở hai tab còn lại.
 */
export function HomePagePage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('tab')
  const tab: TabKey = TABS.some((t) => t.key === raw) ? (raw as TabKey) : 'sections'

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Hệ thống' }]}
        title="Trang Home"
        subtitle="Bật / tắt và sắp xếp các section của trang chủ, quản lý danh sách mentor và đánh giá học viên."
        actions={<HistoryButton entityType={tab === 'sections' ? 'home_section' : tab === 'mentors' ? 'home_mentor' : 'home_review'} />}
      />
      <Card>
        <div className="tabs" role="tablist" aria-label="Mục cấu hình">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === tab}
              className={t.key === tab ? 'tab active' : 'tab'}
              onClick={() => setParams({ tab: t.key }, { replace: true })}
            >
              {t.label}
            </button>
          ))}
        </div>
        {tab === 'sections' ? <SectionsTab /> : tab === 'mentors' ? <MentorsTab /> : <ReviewsTab />}
      </Card>
    </>
  )
}

/* ---------- Section ---------- */

function SectionsTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey: queryKeys.homeSections, queryFn: homeApi.sections })
  // null: chưa sửa gì, dùng thứ tự đang lưu
  const [edited, setEdited] = useState<HomeSection[] | null>(null)
  const original = list.data ? [...list.data].sort((a, b) => a.sortOrder - b.sortOrder) : []
  const draft = edited ?? original
  const dirty = draft.some((s, i) => s.key !== original[i]?.key || s.enabled !== original[i]?.enabled)
  const setDraft = (fn: (d: HomeSection[]) => HomeSection[]) => setEdited(fn(draft))

  const save = useMutation({
    mutationFn: () => homeApi.saveSections(draft.map((s, i) => ({ key: s.key, enabled: s.enabled, sortOrder: i }))),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.homeSections, saved)
      setEdited(null)
      toast.success('Đã lưu trang Home')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const move = (i: number, dir: -1 | 1) =>
    setDraft((d) => {
      const next = [...d]
      const j = i + dir
      if (j < 0 || j >= next.length) return d
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  const toggle = (key: string) => setDraft((d) => d.map((s) => (s.key === key && !s.locked ? { ...s, enabled: !s.enabled } : s)))

  const columns: Column<HomeSection>[] = [
    {
      key: 'order',
      header: '#',
      className: 'is-num',
      render: (s) => <span className="num">{draft.indexOf(s) + 1}</span>,
    },
    {
      key: 'name',
      header: 'Section',
      main: true,
      render: (s) => (
        <span>
          <span className="entity-title">{s.name}</span>
          {s.locked && (
            <Badge tone="gray" icon={Lock}>
              Luôn hiện
            </Badge>
          )}
        </span>
      ),
    },
    {
      key: 'enabled',
      header: 'Hiển thị',
      skeleton: 'badge',
      render: (s) => (
        <RowActions>
          <Switch
            checked={s.enabled}
            onChange={() => toggle(s.key)}
            disabled={s.locked}
            aria-label={s.enabled ? `Tắt ${s.name}` : `Bật ${s.name}`}
          />
        </RowActions>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Sắp xếp</span>,
      className: 'actions',
      skeleton: 'none',
      render: (s) => {
        const i = draft.indexOf(s)
        return (
          <RowActions>
            <IconButton icon={ArrowUp} label={`Đưa ${s.name} lên`} disabled={i === 0} onClick={() => move(i, -1)} />
            <IconButton icon={ArrowDown} label={`Đưa ${s.name} xuống`} disabled={i === draft.length - 1} onClick={() => move(i, 1)} />
          </RowActions>
        )
      },
    },
  ]

  return (
    <>
      <div className="skills-toolbar">
        <p className="mo">Section đã tắt sẽ ẩn khỏi trang chủ, nội dung vẫn giữ. Mục "Mở đầu" luôn hiện. Bấm Lưu để áp dụng thứ tự và bật / tắt.</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <Button disabled={!dirty || save.isPending} onClick={() => setEdited(null)}>
            Hoàn tác
          </Button>
          <Button variant="primary" disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
            Lưu thay đổi
          </Button>
        </div>
      </div>
      {list.isError && !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <DataTable columns={columns} rows={draft} rowKey={(s) => s.key} loading={list.isFetching} skeletonRows={9} isRowDimmed={(s) => !s.enabled} />
      )}
    </>
  )
}

/* ---------- Mentor ---------- */

function MentorsTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey: queryKeys.homeMentors, queryFn: homeApi.mentors })
  const rows = list.data ?? []
  const [editing, setEditing] = useState<HomeMentor | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<HomeMentor | null>(null)
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.homeMentors })

  const toggle = useMutation({
    mutationFn: (m: HomeMentor) => homeApi.updateMentor(m.id, { isActive: !m.isActive }),
    onSuccess: (saved) => {
      invalidate()
      toast.success(saved.isActive ? `Đã hiện ${saved.name}` : `Đã ẩn ${saved.name}`)
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const remove = useMutation({
    mutationFn: (m: HomeMentor) => homeApi.removeMentor(m.id),
    onSuccess: (_, m) => {
      invalidate()
      setDeleting(null)
      toast.success(`Đã xoá ${m.name}`)
    },
    onError: (err) => {
      setDeleting(null)
      toast.error(errorMessage(err))
    },
  })

  const columns: Column<HomeMentor>[] = [
    {
      key: 'name',
      header: 'Mentor',
      main: true,
      render: (m) => (
        <span className="skill-name">
          <Avatar name={m.name} src={m.photoUrl} />
          <span>
            <span className="entity-title">{m.name}</span>
            <span className="entity-sub">{[m.title, m.organization].filter(Boolean).join(' · ')}</span>
          </span>
        </span>
      ),
    },
    { key: 'sort', header: 'Thứ tự', hideOnMobile: true, className: 'is-num', render: (m) => <span className="num">{m.sortOrder}</span> },
    {
      key: 'active',
      header: 'Hiển thị',
      skeleton: 'badge',
      render: (m) => (
        <RowActions>
          <Switch
            checked={m.isActive}
            onChange={() => toggle.mutate(m)}
            disabled={toggle.isPending && toggle.variables?.id === m.id}
            aria-label={m.isActive ? `Ẩn ${m.name}` : `Hiện ${m.name}`}
          />
        </RowActions>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'actions',
      skeleton: 'none',
      render: (m) => (
        <RowActions>
          <IconButton icon={Pencil} label={`Sửa ${m.name}`} onClick={() => setEditing(m)} />
          <IconButton icon={Trash2} label={`Xoá ${m.name}`} danger onClick={() => setDeleting(m)} />
        </RowActions>
      ),
    },
  ]
  const nextSortOrder = rows.length ? Math.max(...rows.map((m) => m.sortOrder)) + 1 : 0

  return (
    <>
      <div className="skills-toolbar">
        <p className="mo">Section Mentor chỉ hiện trên trang chủ khi có ít nhất một mentor đang hiển thị.</p>
        <Button variant="primary" icon={Plus} onClick={() => setEditing(null)}>
          Thêm mentor
        </Button>
      </div>
      {list.isError && !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.isPending && rows.length === 0 ? (
        <EmptyHero
          icon={UserRound}
          title="Chưa có mentor"
          message="Thêm mentor để hiện danh sách ở section Mentor trên trang chủ."
          actions={
            <Button variant="primary" icon={Plus} onClick={() => setEditing(null)}>
              Thêm mentor
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(m) => m.id}
          loading={list.isFetching}
          skeletonRows={4}
          onRowClick={(m) => setEditing(m)}
          isRowDimmed={(m) => !m.isActive}
        />
      )}
      <MentorDrawer
        open={editing !== undefined}
        mentor={editing ?? null}
        nextSortOrder={nextSortOrder}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          invalidate()
          setEditing(undefined)
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Xoá mentor?"
        message={
          <>
            Xoá <b>{deleting?.name}</b> khỏi trang chủ. Muốn tạm ẩn thì tắt Hiển thị thay vì xoá.
          </>
        }
        confirmLabel="Xoá"
        danger
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}

/* ---------- Đánh giá ---------- */

function ReviewsTab() {
  const toast = useToast()
  const queryClient = useQueryClient()
  const list = useQuery({ queryKey: queryKeys.homeReviews, queryFn: homeApi.reviews })
  const rows = list.data ?? []
  const [editing, setEditing] = useState<HomeReview | null | undefined>(undefined)
  const [deleting, setDeleting] = useState<HomeReview | null>(null)
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.homeReviews })

  const toggle = useMutation({
    mutationFn: (r: HomeReview) => homeApi.updateReview(r.id, { isActive: !r.isActive }),
    onSuccess: (saved) => {
      invalidate()
      toast.success(saved.isActive ? 'Đã hiện đánh giá' : 'Đã ẩn đánh giá')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const remove = useMutation({
    mutationFn: (r: HomeReview) => homeApi.removeReview(r.id),
    onSuccess: () => {
      invalidate()
      setDeleting(null)
      toast.success('Đã xoá đánh giá')
    },
    onError: (err) => {
      setDeleting(null)
      toast.error(errorMessage(err))
    },
  })

  const columns: Column<HomeReview>[] = [
    {
      key: 'author',
      header: 'Người viết',
      main: true,
      render: (r) => (
        <span className="skill-name">
          <Avatar name={r.authorName} src={r.avatarUrl} />
          <span>
            <span className="entity-title">{r.authorName}</span>
            <span className="entity-sub">{r.topic}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'content',
      header: 'Nội dung',
      hideOnMobile: true,
      render: (r) => <span className="entity-sub">{r.content.length > 90 ? `${r.content.slice(0, 90)}…` : r.content}</span>,
    },
    {
      key: 'sample',
      header: 'Loại',
      skeleton: 'badge',
      render: (r) => (r.isSample ? <Badge tone="yellow">Mẫu</Badge> : <Badge tone="green">Thật</Badge>),
    },
    {
      key: 'active',
      header: 'Hiển thị',
      skeleton: 'badge',
      render: (r) => (
        <RowActions>
          <Switch
            checked={r.isActive}
            onChange={() => toggle.mutate(r)}
            disabled={toggle.isPending && toggle.variables?.id === r.id}
            aria-label={r.isActive ? `Ẩn đánh giá của ${r.authorName}` : `Hiện đánh giá của ${r.authorName}`}
          />
        </RowActions>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'actions',
      skeleton: 'none',
      render: (r) => (
        <RowActions>
          <IconButton icon={Pencil} label={`Sửa đánh giá của ${r.authorName}`} onClick={() => setEditing(r)} />
          <IconButton icon={Trash2} label={`Xoá đánh giá của ${r.authorName}`} danger onClick={() => setDeleting(r)} />
        </RowActions>
      ),
    },
  ]
  const nextSortOrder = rows.length ? Math.max(...rows.map((r) => r.sortOrder)) + 1 : 0

  return (
    <>
      <div className="skills-toolbar">
        <p className="mo">Đánh giá đánh dấu "Mẫu" hiện kèm nhãn Mẫu trên trang chủ. Thay bằng đánh giá thật của học viên khi có.</p>
        <Button variant="primary" icon={Plus} onClick={() => setEditing(null)}>
          Thêm đánh giá
        </Button>
      </div>
      {list.isError && !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : !list.isPending && rows.length === 0 ? (
        <EmptyHero
          icon={MessageSquareQuote}
          title="Chưa có đánh giá"
          message="Thêm đánh giá của học viên để hiện ở section Đánh giá trên trang chủ."
          actions={
            <Button variant="primary" icon={Plus} onClick={() => setEditing(null)}>
              Thêm đánh giá
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(r) => r.id}
          loading={list.isFetching}
          skeletonRows={5}
          onRowClick={(r) => setEditing(r)}
          isRowDimmed={(r) => !r.isActive}
        />
      )}
      <ReviewDrawer
        open={editing !== undefined}
        review={editing ?? null}
        nextSortOrder={nextSortOrder}
        onClose={() => setEditing(undefined)}
        onSaved={() => {
          invalidate()
          setEditing(undefined)
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Xoá đánh giá?"
        message={
          <>
            Xoá đánh giá của <b>{deleting?.authorName}</b>. Muốn tạm ẩn thì tắt Hiển thị thay vì xoá.
          </>
        }
        confirmLabel="Xoá"
        danger
        busy={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
