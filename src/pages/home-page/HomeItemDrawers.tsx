import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { errorMessage, homeApi, type HomeMentor, type HomeReview } from '@/api'
import { AvatarUpload } from '@/components/AvatarUpload'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Drawer, Field, FormCard, FormRow, Input, Switch, Textarea } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { applyServerErrors } from '@/lib/forms'

const sortOrder = z
  .string()
  .trim()
  .refine((v) => /^\d+$/.test(v), 'Nhập số nguyên')

/* ---------- Mentor ---------- */

interface MentorProps {
  open: boolean
  /** null: thêm mới */
  mentor: HomeMentor | null
  nextSortOrder: number
  onClose(): void
  onSaved(): void
}

const mentorSchema = z.object({
  name: z.string().trim().min(2, 'Nhập tên (tối thiểu 2 ký tự)').max(120, 'Tối đa 120 ký tự'),
  title: z.string().trim().min(2, 'Nhập chức danh').max(160, 'Tối đa 160 ký tự'),
  organization: z.string().trim().max(160, 'Tối đa 160 ký tự'),
  bio: z.string().trim().max(500, 'Tối đa 500 ký tự'),
  photoUrl: z.string().nullable(),
  sortOrder,
  isActive: z.boolean(),
})
type MentorValues = z.infer<typeof mentorSchema>
const MENTOR_FIELDS = ['name', 'title', 'organization', 'bio', 'photoUrl', 'sortOrder', 'isActive'] as const

export function MentorDrawer(props: MentorProps) {
  if (!props.open) return null
  return <MentorForm key={props.mentor?.id ?? 'new'} {...props} />
}

function MentorForm({ mentor, nextSortOrder, onClose, onSaved }: MentorProps) {
  const toast = useToast()
  const isEdit = mentor !== null
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<MentorValues>({
    resolver: zodResolver(mentorSchema),
    defaultValues: {
      name: mentor?.name ?? '',
      title: mentor?.title ?? '',
      organization: mentor?.organization ?? '',
      bio: mentor?.bio ?? '',
      photoUrl: mentor?.photoUrl ?? null,
      sortOrder: String(mentor?.sortOrder ?? nextSortOrder),
      isActive: mentor?.isActive ?? true,
    },
  })
  const name = useWatch({ control, name: 'name' })

  const mutation = useMutation({
    mutationFn: (v: MentorValues) => {
      const body = { ...v, organization: v.organization || null, bio: v.bio || null, sortOrder: Number(v.sortOrder) }
      return isEdit ? homeApi.updateMentor(mentor.id, body) : homeApi.createMentor(body)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? `Đã lưu ${saved.name}` : `Đã thêm ${saved.name}`)
      onSaved()
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError, MENTOR_FIELDS)) toast.error(errorMessage(err))
    },
  })

  return (
    <Drawer
      open
      title={isEdit ? 'Sửa mentor' : 'Thêm mentor'}
      subtitle="Hiện ở section Mentor trên trang Home"
      onClose={onClose}
      onSubmit={handleSubmit((v) => {
        if (isEdit && !isDirty) return onClose()
        mutation.mutate(v)
      })}
      submitLabel={isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
      footerLeft={isEdit && <HistoryButton entityType="home_mentor" entityId={mentor.id} label={mentor.name} />}
      busy={mutation.isPending}
    >
      <FormCard title="Thông tin mentor">
        <Field label="Ảnh" hint="Ảnh vuông, tối đa 5 MB">
          <Controller
            control={control}
            name="photoUrl"
            render={({ field }) => <AvatarUpload name={name} value={field.value} onChange={field.onChange} />}
          />
        </Field>
        <Field label="Họ tên" htmlFor="m-name" required error={errors.name?.message}>
          <Input id="m-name" invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <FormRow>
          <Field label="Chức danh" htmlFor="m-title" required error={errors.title?.message}>
            <Input id="m-title" placeholder="Vd: Brand Manager" invalid={Boolean(errors.title)} {...register('title')} />
          </Field>
          <Field label="Đơn vị" htmlFor="m-org" error={errors.organization?.message}>
            <Input id="m-org" invalid={Boolean(errors.organization)} {...register('organization')} />
          </Field>
        </FormRow>
        <Field label="Giới thiệu ngắn" htmlFor="m-bio" error={errors.bio?.message}>
          <Textarea id="m-bio" rows={3} invalid={Boolean(errors.bio)} {...register('bio')} />
        </Field>
        <Field label="Thứ tự" htmlFor="m-sort" error={errors.sortOrder?.message} hint="Số nhỏ hiện trước">
          <Input id="m-sort" type="number" inputMode="numeric" min={0} step={1} style={{ maxWidth: 160 }} invalid={Boolean(errors.sortOrder)} {...register('sortOrder')} />
        </Field>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Hiện trên trang Home" />}
        />
      </FormCard>
    </Drawer>
  )
}

/* ---------- Review ---------- */

interface ReviewProps {
  open: boolean
  review: HomeReview | null
  nextSortOrder: number
  onClose(): void
  onSaved(): void
}

const reviewSchema = z.object({
  authorName: z.string().trim().min(2, 'Nhập tên người viết').max(120, 'Tối đa 120 ký tự'),
  authorRole: z.string().trim().max(160, 'Tối đa 160 ký tự'),
  topic: z.string().trim().min(2, 'Nhập chủ đề').max(160, 'Tối đa 160 ký tự'),
  content: z.string().trim().min(10, 'Nhập nội dung (tối thiểu 10 ký tự)').max(1000, 'Tối đa 1000 ký tự'),
  avatarUrl: z.string().nullable(),
  isSample: z.boolean(),
  sortOrder,
  isActive: z.boolean(),
})
type ReviewValues = z.infer<typeof reviewSchema>
const REVIEW_FIELDS = ['authorName', 'authorRole', 'topic', 'content', 'avatarUrl', 'isSample', 'sortOrder', 'isActive'] as const

export function ReviewDrawer(props: ReviewProps) {
  if (!props.open) return null
  return <ReviewForm key={props.review?.id ?? 'new'} {...props} />
}

function ReviewForm({ review, nextSortOrder, onClose, onSaved }: ReviewProps) {
  const toast = useToast()
  const isEdit = review !== null
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      authorName: review?.authorName ?? '',
      authorRole: review?.authorRole ?? '',
      topic: review?.topic ?? '',
      content: review?.content ?? '',
      avatarUrl: review?.avatarUrl ?? null,
      isSample: review?.isSample ?? false,
      sortOrder: String(review?.sortOrder ?? nextSortOrder),
      isActive: review?.isActive ?? true,
    },
  })
  const authorName = useWatch({ control, name: 'authorName' })

  const mutation = useMutation({
    mutationFn: (v: ReviewValues) => {
      const body = { ...v, authorRole: v.authorRole || null, sortOrder: Number(v.sortOrder) }
      return isEdit ? homeApi.updateReview(review.id, body) : homeApi.createReview(body)
    },
    onSuccess: () => {
      toast.success(isEdit ? 'Đã lưu đánh giá' : 'Đã thêm đánh giá')
      onSaved()
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError, REVIEW_FIELDS)) toast.error(errorMessage(err))
    },
  })

  return (
    <Drawer
      open
      title={isEdit ? 'Sửa đánh giá' : 'Thêm đánh giá'}
      subtitle="Hiện ở section Đánh giá học viên trên trang Home"
      onClose={onClose}
      onSubmit={handleSubmit((v) => {
        if (isEdit && !isDirty) return onClose()
        mutation.mutate(v)
      })}
      submitLabel={isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
      footerLeft={isEdit && <HistoryButton entityType="home_review" entityId={review.id} label={review.authorName} />}
      busy={mutation.isPending}
    >
      <FormCard title="Người viết">
        <Field label="Ảnh đại diện" hint="Không bắt buộc; để trống sẽ hiện chữ cái đầu">
          <Controller
            control={control}
            name="avatarUrl"
            render={({ field }) => <AvatarUpload name={authorName} value={field.value} onChange={field.onChange} />}
          />
        </Field>
        <FormRow>
          <Field label="Tên" htmlFor="r-name" required error={errors.authorName?.message}>
            <Input id="r-name" invalid={Boolean(errors.authorName)} {...register('authorName')} />
          </Field>
          <Field label="Vai trò / trường" htmlFor="r-role" error={errors.authorRole?.message}>
            <Input id="r-role" placeholder="Vd: Sinh viên năm 3" invalid={Boolean(errors.authorRole)} {...register('authorRole')} />
          </Field>
        </FormRow>
      </FormCard>
      <FormCard title="Nội dung">
        <Field label="Chủ đề" htmlFor="r-topic" required error={errors.topic?.message}>
          <Input id="r-topic" placeholder="Vd: Luyện case Marketing" invalid={Boolean(errors.topic)} {...register('topic')} />
        </Field>
        <Field label="Đánh giá" htmlFor="r-content" required error={errors.content?.message}>
          <Textarea id="r-content" rows={5} invalid={Boolean(errors.content)} {...register('content')} />
        </Field>
        <Field label="Thứ tự" htmlFor="r-sort" error={errors.sortOrder?.message} hint="Số nhỏ hiện trước">
          <Input id="r-sort" type="number" inputMode="numeric" min={0} step={1} style={{ maxWidth: 160 }} invalid={Boolean(errors.sortOrder)} {...register('sortOrder')} />
        </Field>
        <Controller
          control={control}
          name="isSample"
          render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} label="Đánh giá mẫu" description='Hiện nhãn "Mẫu" trên trang Home; tắt khi đã thay bằng đánh giá thật' />
          )}
        />
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => <Switch checked={field.value} onChange={field.onChange} label="Hiện trên trang Home" />}
        />
      </FormCard>
    </Drawer>
  )
}
