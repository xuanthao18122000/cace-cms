import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { errorMessage } from '@/api'
import { materialCategoryApi } from '@/api/http/materials'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Drawer, Field, FormCard, Input, Switch } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { applyServerErrors } from '@/lib/forms'
import type { MaterialCategory } from '@/types/library'

interface Props {
  open: boolean
  /** null: thêm mới */
  category: MaterialCategory | null
  nextSortOrder: number
  onClose(): void
  onSaved(category: MaterialCategory): void
}

const schema = z.object({
  name: z.string().trim().min(2, 'Nhập tên (tối thiểu 2 ký tự)').max(100, 'Tối đa 100 ký tự'),
  nameEn: z.string().trim().max(100, 'Tối đa 100 ký tự'),
  sortOrder: z
    .string()
    .trim()
    .refine((v) => /^\d+$/.test(v) && Number(v) <= 9999, 'Nhập số nguyên từ 0 đến 9999'),
  isActive: z.boolean(),
})
type FormValues = z.infer<typeof schema>

const FIELDS = ['name', 'nameEn', 'sortOrder', 'isActive'] as const

export function MaterialCategoryDrawer(props: Props) {
  if (!props.open) return null
  return <CategoryForm key={props.category?.id ?? 'new'} {...props} />
}

function CategoryForm({ category, nextSortOrder, onClose, onSaved }: Props) {
  const toast = useToast()
  const isEdit = category !== null
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? '',
      nameEn: category?.nameEn ?? '',
      sortOrder: String(category?.sortOrder ?? nextSortOrder),
      isActive: category?.isActive ?? true,
    },
  })

  const mutation = useMutation({
    mutationFn: (v: FormValues) => {
      const body = { name: v.name, nameEn: v.nameEn || null, sortOrder: Number(v.sortOrder), isActive: v.isActive }
      return isEdit ? materialCategoryApi.update(category.id, body) : materialCategoryApi.create(body)
    },
    onSuccess: (saved) => {
      toast.success(isEdit ? `Đã lưu ${saved.name}` : `Đã thêm ${saved.name}`)
      onSaved(saved)
    },
    onError: (err) => {
      if (!applyServerErrors(err, setError, FIELDS)) toast.error(errorMessage(err))
    },
  })

  return (
    <Drawer
      open
      title={isEdit ? 'Sửa danh mục tài liệu' : 'Thêm danh mục tài liệu'}
      subtitle={isEdit ? <span className="mono">{category.slug}</span> : 'Đường dẫn tự tạo theo tên'}
      onClose={onClose}
      onSubmit={handleSubmit((v) => {
        if (isEdit && !isDirty) return onClose()
        mutation.mutate(v)
      })}
      submitLabel={isEdit ? 'Lưu thay đổi' : 'Thêm mới'}
      footerLeft={isEdit && <HistoryButton entityType="material_category" entityId={category.id} label={category.name} />}
      busy={mutation.isPending}
    >
      <FormCard title="Thông tin danh mục">
        <Field label="Tên" htmlFor="mc-name" required error={errors.name?.message}>
          <Input id="mc-name" placeholder="Vd: Khung phân tích" invalid={Boolean(errors.name)} {...register('name')} />
        </Field>
        <Field label="Tên tiếng Anh" htmlFor="mc-name-en" error={errors.nameEn?.message} hint="Hiện khi người xem chọn EN; để trống thì dùng tên tiếng Việt">
          <Input id="mc-name-en" placeholder="Vd: Frameworks" invalid={Boolean(errors.nameEn)} {...register('nameEn')} />
        </Field>
        <Field label="Thứ tự" htmlFor="mc-sort" error={errors.sortOrder?.message} hint="Số nhỏ đứng trước trong thanh danh mục trên web">
          <Input id="mc-sort" type="number" inputMode="numeric" step={1} min={0} style={{ maxWidth: 160 }} invalid={Boolean(errors.sortOrder)} {...register('sortOrder')} />
        </Field>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <Switch checked={field.value} onChange={field.onChange} label="Đang dùng" description="Tắt để ẩn tab này trên web; tài liệu đã gắn vẫn hiện ở mục Tất cả" />
          )}
        />
      </FormCard>
    </Drawer>
  )
}
