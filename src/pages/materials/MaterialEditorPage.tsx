import { useEffect, useRef, useState, type FormEvent } from 'react'
import clsx from 'clsx'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useBlocker, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpenText, Check, ExternalLink, FileText, Image as ImageIcon, Send, Tags, Trash2 } from 'lucide-react'
import { ApiError, errorMessage } from '@/api'
import { materialApi, materialCategoryApi, materialKeys } from '@/api/http/materials'
import { RichTextEditor } from '@/components/editor/RichTextEditor'
import { HistoryButton } from '@/components/history/HistoryButton'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyHero,
  ErrorState,
  Field,
  Input,
  LinkButton,
  Loading,
  PageHeader,
  Segmented,
  Select,
  Switch,
  Textarea,
  type SelectOption,
} from '@/components/ui'
import { config } from '@/config'
import { useToast } from '@/contexts/toast'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { applyServerErrors } from '@/lib/forms'
import type { AdminMaterial, MaterialInput, MaterialKind } from '@/types/library'
import { formatDate, formatDateTime, formatRelative } from '@/utils/format'
import { toSlug } from '@/utils/text'
import { CoverUpload } from '../cases/CoverUpload'
import { PdfUpload } from '../cases/PdfUpload'
import { KIND_HINT, KIND_LABEL, MATERIALS_PATH, materialWebUrl, STATUS_LABEL } from './materialLabels'
import { MaterialStatusBadge } from './materialBits'

const SUMMARY_MAX = 500

const schema = z
  .object({
    title: z.string().trim().min(3, 'Tiêu đề tối thiểu 3 ký tự').max(200, 'Tối đa 200 ký tự'),
    slug: z
      .string()
      .trim()
      .max(140, 'Tối đa 140 ký tự')
      .refine((v) => v === '' || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v), 'Chỉ gồm chữ thường không dấu, số và gạch ngang'),
    summary: z.string().trim().max(SUMMARY_MAX, `Tối đa ${SUMMARY_MAX} ký tự`),
    kind: z.enum(['pdf', 'video', 'article', 'link']),
    content: z.string().max(200_000, 'Nội dung quá dài'),
    file: z.object({ url: z.string(), name: z.string(), size: z.number().nullable() }).nullable(),
    externalUrl: z
      .string()
      .trim()
      .max(1000, 'Tối đa 1000 ký tự')
      .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Liên kết phải bắt đầu bằng http:// hoặc https://'),
    coverUrl: z.string().nullable(),
    categoryId: z.string(),
    access: z.enum(['free', 'premium']),
    status: z.enum(['draft', 'published']),
    isFeatured: z.boolean(),
    sortOrder: z
      .string()
      .trim()
      .refine((v) => /^\d+$/.test(v) && Number(v) <= 9999, 'Từ 0 đến 9999'),
  })
  // Xuất bản: mỗi dạng cần phần chính của nó (máy chủ cũng kiểm)
  .superRefine((v, ctx) => {
    if (v.status !== 'published') return
    if (v.kind === 'pdf' && !v.file) ctx.addIssue({ code: 'custom', path: ['file'], message: 'Cần tải file PDF lên trước khi xuất bản' })
    if ((v.kind === 'video' || v.kind === 'link') && !v.externalUrl)
      ctx.addIssue({ code: 'custom', path: ['externalUrl'], message: v.kind === 'video' ? 'Cần link video trước khi xuất bản' : 'Cần liên kết trước khi xuất bản' })
    if (v.kind === 'article' && !v.content.replace(/<[^>]*>/g, '').trim() && !/<img\s/i.test(v.content))
      ctx.addIssue({ code: 'custom', path: ['content'], message: 'Cần nội dung bài viết trước khi xuất bản' })
  })
type FormValues = z.infer<typeof schema>

const FIELDS = ['title', 'slug', 'summary', 'kind', 'content', 'file', 'externalUrl', 'coverUrl', 'categoryId', 'access', 'status', 'isFeatured', 'sortOrder'] as const
const SERVER_ALIAS = { fileUrl: 'file' } as const

const KIND_SEGMENTS = (Object.keys(KIND_LABEL) as MaterialKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))
const ACCESS_SEGMENTS = [
  { value: 'free' as const, label: 'Free' },
  { value: 'premium' as const, label: 'Trả phí' },
]
const STATUS_SELECT: SelectOption[] = [
  { value: 'draft', label: STATUS_LABEL.draft, description: 'Chỉ thấy trong trang quản trị' },
  { value: 'published', label: STATUS_LABEL.published, description: 'Hiện ở Kho tài liệu trên web' },
]

const toValues = (m: AdminMaterial | null, keep?: { content: string }): FormValues => ({
  title: m?.title ?? '',
  slug: m?.slug ?? '',
  summary: m?.summary ?? '',
  kind: m?.kind ?? 'pdf',
  content: keep?.content ?? m?.content ?? '',
  file: m?.fileUrl ? { url: m.fileUrl, name: m.fileName ?? 'tai-lieu.pdf', size: m.fileSize } : null,
  externalUrl: m?.externalUrl ?? '',
  coverUrl: m?.coverUrl ?? null,
  categoryId: m?.category?.id ?? '',
  access: m?.access ?? 'free',
  status: m?.status ?? 'draft',
  isFeatured: m?.isFeatured ?? false,
  sortOrder: String(m?.sortOrder ?? 0),
})

export function MaterialEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const detail = useQuery({ queryKey: materialKeys.detail(id ?? ''), queryFn: () => materialApi.get(id ?? ''), enabled: Boolean(id) })

  if (id && detail.isPending) return <Loading />
  if (id && detail.isError && !detail.data) {
    const notFound = detail.error instanceof ApiError && detail.error.status === 404
    return (
      <Card>
        {notFound ? (
          <EmptyHero
            icon={FileText}
            tone="gray"
            title="Không tìm thấy tài liệu"
            message="Tài liệu có thể đã bị xoá."
            actions={
              <Button icon={ArrowLeft} onClick={() => navigate(MATERIALS_PATH)}>
                Về danh sách
              </Button>
            }
          />
        ) : (
          <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
        )}
      </Card>
    )
  }
  return <MaterialForm key={id ?? 'new'} item={detail.data ?? null} />
}

function MaterialForm({ item }: { item: AdminMaterial | null }) {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = item === null
  const allowLeave = useRef(false)
  const categories = useQuery({ queryKey: materialKeys.categories, queryFn: materialCategoryApi.list })

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    reset,
    getFieldState,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(item) })

  const [summary, status, slug, kind] = useWatch({ control, name: ['summary', 'status', 'slug', 'kind'] })

  const categoryOptions: SelectOption[] = [{ value: '', label: 'Không chọn' }]
  for (const c of categories.data ?? []) {
    if (c.isActive || c.id === item?.category?.id) categoryOptions.push({ value: c.id, label: c.name, description: c.isActive ? undefined : 'Đang ẩn' })
  }

  const mutation = useMutation({
    mutationFn: (v: FormValues) => {
      const body: MaterialInput = {
        title: v.title,
        kind: v.kind,
        summary: v.summary,
        content: v.content,
        fileUrl: v.file?.url ?? null,
        fileName: v.file?.name ?? null,
        fileSize: v.file?.size ?? null,
        externalUrl: v.externalUrl || null,
        coverUrl: v.coverUrl,
        categoryId: v.categoryId || null,
        access: v.access,
        status: v.status,
        isFeatured: v.isFeatured,
        sortOrder: Number(v.sortOrder),
        // Bỏ trống: máy chủ sinh từ tiêu đề (khi tạo) hoặc giữ đường dẫn cũ (khi sửa)
        ...(v.slug ? { slug: v.slug } : {}),
      }
      return isNew ? materialApi.create(body) : materialApi.update(item.id, body)
    },
    onSuccess: (saved, v) => {
      queryClient.setQueryData(materialKeys.detail(saved.id), saved)
      queryClient.invalidateQueries({ queryKey: materialKeys.all })
      queryClient.invalidateQueries({ queryKey: materialKeys.categories })
      reset(toValues(saved, { content: v.content }))
      toast.success(isNew ? `Đã tạo tài liệu ${saved.title}` : 'Đã lưu thay đổi')
      if (isNew) {
        allowLeave.current = true
        navigate(`${MATERIALS_PATH}/${saved.id}`, { replace: true })
      }
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError, FIELDS, SERVER_ALIAS)) toast.error(errorMessage(err))
    },
  })

  const remove = useMutation({
    mutationFn: () => materialApi.remove(item?.id ?? ''),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: materialKeys.all })
      queryClient.invalidateQueries({ queryKey: materialKeys.categories })
      toast.success('Đã xoá tài liệu')
      allowLeave.current = true
      navigate(MATERIALS_PATH, { replace: true })
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const [confirmDelete, setConfirmDelete] = useState(false)

  const saving = useRef(false)
  const submit = handleSubmit(
    async (v) => {
      await mutation.mutateAsync(v).catch(() => undefined)
    },
    () => toast.error('Kiểm tra lại các trường được đánh dấu đỏ'),
  )
  const save = () => {
    if (saving.current || mutation.isPending) return
    saving.current = true
    void submit().finally(() => {
      saving.current = false
    })
  }
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // Bỏ qua submit nổi bọt từ hộp thoại vẽ qua portal (vd hộp chèn liên kết)
    if (e.target !== e.currentTarget) return
    save()
  }

  // Ctrl/Cmd + S để lưu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveRef.current()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const blocker = useBlocker(({ currentLocation, nextLocation }) => isDirty && !allowLeave.current && currentLocation.pathname !== nextLocation.pathname)
  useUnsavedChanges(isDirty)

  const busy = mutation.isPending
  const summaryLength = summary.trim().length
  const slugField = register('slug')
  const isArticle = kind === 'article'
  const needsUrl = kind === 'video' || kind === 'link'

  const saveInfo = isDirty ? (
    <span className="save-state dirty">Có thay đổi chưa lưu</span>
  ) : item ? (
    <span className="save-state" title={formatDateTime(item.updatedAt)}>
      Đã lưu {formatRelative(item.updatedAt)}
    </span>
  ) : (
    <span className="save-state">Chưa lưu</span>
  )

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }, { label: 'Kho tài liệu', to: MATERIALS_PATH }]}
        title={
          isNew ? (
            'Thêm tài liệu'
          ) : (
            <>
              {item.title} <MaterialStatusBadge status={item.status} />
            </>
          )
        }
        subtitle={isNew ? 'Soạn tài liệu, chọn quyền xem và xuất bản lên Kho tài liệu' : <span className="mono">/kho-tai-lieu/{item.slug}</span>}
        actions={
          item && (
            <>
              <HistoryButton entityType="material" entityId={item.id} label={item.title} />
              {item.status === 'published' && (
                <Button icon={ExternalLink} onClick={() => window.open(materialWebUrl(config.webUrl, item.slug), '_blank', 'noopener,noreferrer')}>
                  Xem trên web
                </Button>
              )}
            </>
          )
        }
      />

      <form className="case-editor" onSubmit={onSubmit} noValidate autoComplete="off">
        <div className="case-main">
          <Card icon={FileText} title="Thông tin chung">
            <Field label="Tiêu đề" htmlFor="m-title" required error={errors.title?.message}>
              <Input
                id="m-title"
                className="input-lg"
                placeholder="Vd: Bộ khung phân tích thị trường cho người mới"
                invalid={Boolean(errors.title)}
                {...register('title', {
                  onChange: (e) => {
                    if (isNew && !getFieldState('slug').isDirty) setValue('slug', toSlug(e.target.value, 140), { shouldValidate: Boolean(errors.slug) })
                  },
                })}
              />
            </Field>
            <Field
              label="Đường dẫn"
              htmlFor="m-slug"
              error={errors.slug?.message}
              hint={
                <>
                  {isNew ? 'Tự tạo theo tiêu đề, có thể sửa. ' : 'Đổi đường dẫn sẽ làm link cũ không mở được. '}
                  <span className="mono">/kho-tai-lieu/{slug || '…'}</span>
                </>
              }
            >
              <Input
                id="m-slug"
                className="mono"
                spellCheck={false}
                invalid={Boolean(errors.slug)}
                {...slugField}
                onChange={(e) => {
                  e.target.value = e.target.value.toLowerCase().replace(/\s+/g, '-')
                  return slugField.onChange(e)
                }}
              />
            </Field>
            <Field label="Tóm tắt" htmlFor="m-summary" error={errors.summary?.message} hint="Hiện trên thẻ tài liệu, kể cả khi tài liệu đang khoá">
              <Textarea id="m-summary" rows={3} placeholder="Một, hai câu cho người học biết tài liệu này giúp gì" invalid={Boolean(errors.summary)} {...register('summary')} />
              <div className={clsx('char-count', summaryLength > SUMMARY_MAX && 'over')}>
                {summaryLength}/{SUMMARY_MAX}
              </div>
            </Field>
            <Field label="Dạng tài liệu" required error={errors.kind?.message} hint={KIND_HINT[kind]}>
              <Controller control={control} name="kind" render={({ field }) => <Segmented options={KIND_SEGMENTS} value={field.value} onChange={field.onChange} disabled={busy} />} />
            </Field>
            {kind === 'pdf' && (
              <Field label="File PDF" required error={errors.file?.message}>
                <Controller
                  control={control}
                  name="file"
                  render={({ field }) => (
                    <PdfUpload value={field.value} onChange={(v) => field.onChange(v)} disabled={busy} label="Tải file PDF lên" hint="Tối đa 20 MB. Tài liệu trả phí: người chưa có gói không thấy file." />
                  )}
                />
              </Field>
            )}
            {needsUrl && (
              <Field label={kind === 'video' ? 'Link video' : 'Liên kết'} htmlFor="m-url" required error={errors.externalUrl?.message}>
                <Input
                  id="m-url"
                  type="url"
                  spellCheck={false}
                  placeholder={kind === 'video' ? 'https://www.youtube.com/watch?v=…' : 'https://…'}
                  invalid={Boolean(errors.externalUrl)}
                  {...register('externalUrl')}
                />
              </Field>
            )}
          </Card>

          <Card
            icon={BookOpenText}
            title={isArticle ? 'Nội dung bài viết' : 'Giới thiệu chi tiết'}
            subtitle={isArticle ? 'Bắt buộc khi xuất bản' : 'Không bắt buộc: mô tả thêm hiện dưới file / video / liên kết'}
          >
            <Controller
              control={control}
              name="content"
              render={({ field }) => (
                <RichTextEditor
                  id="m-content"
                  value={field.value}
                  onChange={field.onChange}
                  placeholder={isArticle ? 'Viết nội dung bài…' : 'Mô tả thêm (không bắt buộc)…'}
                  invalid={Boolean(errors.content)}
                  disabled={busy}
                />
              )}
            />
            {errors.content && <div className="field-error">{errors.content.message}</div>}
          </Card>
        </div>

        <aside className="case-side">
          <Card icon={Send} title="Xuất bản">
            <Field label="Trạng thái" htmlFor="m-status" error={errors.status?.message}>
              <Controller control={control} name="status" render={({ field }) => <Select id="m-status" value={field.value} onChange={field.onChange} options={STATUS_SELECT} />} />
            </Field>
            <Field label="Quyền xem" error={errors.access?.message} hint="Trả phí: chỉ gói có quyền xem case Premium (và quản trị) mở được file, video, nội dung">
              <Controller control={control} name="access" render={({ field }) => <Segmented options={ACCESS_SEGMENTS} value={field.value} onChange={field.onChange} disabled={busy} />} />
            </Field>
            <Controller
              control={control}
              name="isFeatured"
              render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Nổi bật" description="Đứng đầu danh sách trên web" />}
            />
            {item && (
              <dl className="meta-list">
                {item.publishedAt && (
                  <div>
                    <dt>Xuất bản</dt>
                    <dd>{formatDateTime(item.publishedAt)}</dd>
                  </div>
                )}
                <div>
                  <dt>Cập nhật</dt>
                  <dd>{formatDateTime(item.updatedAt)}</dd>
                </div>
                <div>
                  <dt>Tạo</dt>
                  <dd>
                    {formatDate(item.createdAt)}
                    {item.createdBy && ` · ${item.createdBy.fullName}`}
                  </dd>
                </div>
              </dl>
            )}
            {item && (
              <div className="publish-danger">
                <LinkButton
                  icon={Trash2}
                  className="danger"
                  onClick={() => setConfirmDelete(true)}
                >
                  Xoá tài liệu
                </LinkButton>
              </div>
            )}
          </Card>

          <Card icon={ImageIcon} title="Ảnh bìa">
            <Controller control={control} name="coverUrl" render={({ field }) => <CoverUpload value={field.value} onChange={(url) => field.onChange(url)} disabled={busy} />} />
            {errors.coverUrl && <div className="field-error">{errors.coverUrl.message}</div>}
          </Card>

          <Card icon={Tags} title="Phân loại">
            <Field label="Danh mục" htmlFor="m-category" error={errors.categoryId?.message}>
              <Controller
                control={control}
                name="categoryId"
                render={({ field }) => (
                  <Select id="m-category" value={field.value} onChange={field.onChange} options={categoryOptions} placeholder="Chọn danh mục" invalid={Boolean(errors.categoryId)} />
                )}
              />
            </Field>
            <Field label="Thứ tự" htmlFor="m-sort" error={errors.sortOrder?.message} hint="Số nhỏ đứng trước (sau tài liệu nổi bật)">
              <Input id="m-sort" type="number" inputMode="numeric" min={0} max={9999} style={{ maxWidth: 160 }} invalid={Boolean(errors.sortOrder)} {...register('sortOrder')} />
            </Field>
          </Card>
        </aside>

        <div className="case-savebar">
          <div className="savebar-info">
            <span className="save-status">{STATUS_LABEL[status]}</span>
            {saveInfo}
          </div>
          <span className="savebar-hint">
            <kbd>Ctrl</kbd> <kbd>S</kbd> để lưu
          </span>
          <Button variant="primary" type="submit" icon={Check} loading={busy}>
            {isNew ? 'Tạo tài liệu' : 'Lưu'}
          </Button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDelete}
        title="Xoá tài liệu?"
        message={
          <>
            Xoá <b>{item?.title}</b> khỏi Kho tài liệu. Thao tác này không hoàn tác được.
          </>
        }
        confirmLabel="Xoá"
        danger
        busy={remove.isPending}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => remove.mutate()}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Rời trang khi chưa lưu?"
        message="Các thay đổi chưa lưu của tài liệu này sẽ mất."
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        danger
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </>
  )
}
