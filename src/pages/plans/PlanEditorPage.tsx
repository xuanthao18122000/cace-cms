import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Eye, Gem, KeyRound, ListChecks, ReceiptText, Repeat, SearchX, Tag } from 'lucide-react'
import { ApiError, errorMessage, planApi } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Badge, Button, Card, EmptyHero, ErrorState, Field, FormRow, InfoBox, Input, LeaveGuard, Loading, OptionBox, PageHeader, SaveBar, Select, Switch, Textarea } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { usePlanPermissionsQuery, usePlansQuery } from '@/hooks/queries'
import { applyServerErrors } from '@/lib/forms'
import { queryKeys } from '@/lib/queryClient'
import type { Plan, PlanPermission } from '@/types'
import { CASE_LIMIT_PERIODS } from './planLabels'

import { MAX_CASE_LIMIT, MAX_FEATURES, MAX_TIER, PLAN_FIELDS, planSchema, priceErrorPath, toPlanInput, toPlanValues, type PlanFormValues } from './planForm'
import { PlanPricesEditor } from './PlanPricesEditor'

/** Thêm / sửa gói (`/plans/new`, `/plans/:id`). */
export function PlanEditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const list = usePlansQuery()
  const perms = usePlanPermissionsQuery()
  const back = (
    <Button icon={ArrowLeft} onClick={() => navigate('/plans')}>
      Về danh sách gói
    </Button>
  )
  if (list.isPending) return <Loading />
  if (list.isError && !list.data)
    return (
      <Card>
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      </Card>
    )
  const rows = list.data ?? []
  const plan = id ? (rows.find((p) => p.id === id) ?? null) : null
  // Vừa tạo xong, danh sách đang tải lại thì chờ; tải xong mà không có mới báo không thấy
  if (id && !plan)
    return list.isFetching ? (
      <Loading />
    ) : (
      <Card>
        <EmptyHero icon={SearchX} tone="gray" title="Không tìm thấy gói" message="Gói có thể đã bị xoá." actions={back} />
      </Card>
    )
  const nextSortOrder = rows.length ? Math.max(...rows.map((p) => p.sortOrder)) + 1 : 0
  return <PlanForm key={id ?? 'new'} plan={plan} permissions={perms.data ?? []} nextSortOrder={nextSortOrder} />
}

function PlanForm({ plan, permissions, nextSortOrder }: { plan: Plan | null; permissions: PlanPermission[]; nextSortOrder: number }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // Vừa tạo xong: chuyển sang /plans/:id không hỏi
  const allowLeave = useRef(false)
  const toast = useToast()
  const [pricesError, setPricesError] = useState<string | null>(null)
  const isEdit = plan !== null
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<PlanFormValues>({
    resolver: zodResolver(planSchema),
    defaultValues: toPlanValues(plan, nextSortOrder),
  })
  const isDefault = useWatch({ control, name: 'isDefault' })
  const unlimitedCases = useWatch({ control, name: 'unlimitedCases' })

  const mutation = useMutation({
    mutationFn: (v: PlanFormValues) => {
      const body = toPlanInput(v)
      return isEdit ? planApi.update(plan.id, body) : planApi.create(body)
    },
    onMutate: () => setPricesError(null),
    onSuccess: (saved) => {
      toast.success(isEdit ? `Đã lưu gói ${saved.name}` : `Đã thêm gói ${saved.name}`)
      // Đổi gói mặc định ảnh hưởng gói khác, nên tải lại cả danh sách
      void queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      // Nạp lại từ máy chủ: chu kỳ mới có id, chu kỳ đã có đơn bị xoá quay lại ở trạng thái tắt
      if (isEdit) return reset(toPlanValues(saved, nextSortOrder))
      allowLeave.current = true
      navigate(`/plans/${saved.id}`, { replace: true })
    },
    onError: (err) => {
      let applied = applyServerErrors(err, setError, PLAN_FIELDS)
      if (err instanceof ApiError) {
        // Lỗi của từng dòng chu kỳ giá gắn vào đúng ô
        for (const [key, message] of Object.entries(err.fieldErrors)) {
          const at = priceErrorPath(key)
          if (!at) continue
          if (at.index !== null && at.field) setError(`prices.${at.index}.${at.field}`, { type: 'server', message }, { shouldFocus: !applied })
          else setPricesError(at.index !== null ? `Chu kỳ ${at.index + 1}: ${message}` : message)
          applied = true
        }
        if (err.code === 'CACE_PLAN_RULE') {
          setPricesError(errorMessage(err))
          applied = false
        }
      }
      if (applied) toast.error('Kiểm tra lại các trường được đánh dấu đỏ')
      else toast.error(errorMessage(err))
    },
  })

  const onDefaultChange = (on: boolean) => {
    setValue('isDefault', on, { shouldDirty: true })
    // Gói mặc định luôn miễn phí, bậc 0 và đang bật. Chu kỳ giá giữ trong form để tắt đi là có lại.
    if (on) setValue('isActive', true, { shouldDirty: true })
  }

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }, { label: 'Gói dịch vụ', to: '/plans' }]}
        title={
          isEdit ? (
            <>
              {plan.name} {plan.isActive ? <Badge tone="green">Đang bật</Badge> : <Badge tone="gray">Đã tắt</Badge>}
            </>
          ) : (
            'Thêm gói'
          )
        }
        subtitle={isEdit ? <span className="mono">{plan.code}</span> : 'Gói mới hiện ở trang Bảng giá trên web khi đang bật'}
        actions={
          <>
            {isEdit && <HistoryButton entityType="plan" entityId={plan.id} label={plan.name} />}
            <Button icon={ReceiptText} onClick={() => navigate('/orders')}>
              Xem đơn hàng
            </Button>
            <Button icon={ArrowLeft} onClick={() => navigate('/plans')}>
              Danh sách
            </Button>
          </>
        }
      />
      <form className="case-editor" onSubmit={handleSubmit(
          (v) => (isEdit && !isDirty ? undefined : mutation.mutate(v)),
          () => toast.error('Kiểm tra lại các trường được đánh dấu đỏ'),
        )} noValidate autoComplete="off">
        <div className="case-main">
          <Card icon={Gem} title="Thông tin gói">
            <FormRow>
              <Field label="Tên gói" htmlFor="p-name" required error={errors.name?.message}>
                <Input id="p-name" placeholder="Vd: Pro" invalid={Boolean(errors.name)} {...register('name')} />
              </Field>
              <Field label="Mã gói" htmlFor="p-code" required error={errors.code?.message} hint="Chữ thường, số, gạch ngang; dùng trong đơn hàng và báo cáo">
                <Input id="p-code" className="mono" placeholder="Vd: pro" autoCapitalize="off" invalid={Boolean(errors.code)} {...register('code')} />
              </Field>
            </FormRow>
            <Field label="Tên tiếng Anh" htmlFor="p-name-en" error={errors.nameEn?.message} hint="Hiện khi người xem chọn EN; để trống thì dùng tên tiếng Việt">
              <Input id="p-name-en" placeholder="Vd: Pro" invalid={Boolean(errors.nameEn)} {...register('nameEn')} />
            </Field>
            <Field label="Mô tả ngắn" htmlFor="p-tagline" error={errors.tagline?.message} hint="Một câu dưới tên gói trên trang Bảng giá">
              <Input id="p-tagline" placeholder="Vd: Dành cho người luyện case nghiêm túc" invalid={Boolean(errors.tagline)} {...register('tagline')} />
            </Field>
            <Field label="Mô tả ngắn (tiếng Anh)" htmlFor="p-tagline-en" error={errors.taglineEn?.message}>
              <Input id="p-tagline-en" placeholder="Vd: For serious case practice" invalid={Boolean(errors.taglineEn)} {...register('taglineEn')} />
            </Field>
          </Card>
          <Card icon={Tag} title="Giá & chu kỳ" subtitle="Một gói có nhiều chu kỳ: theo ngày, tháng, năm hoặc trọn đời">
            <div className="field">
              <Controller
                control={control}
                name="isDefault"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={onDefaultChange}
                    label="Gói mặc định"
                    description="Gói mặc định là quyền của mọi người chưa mua gói: luôn miễn phí và đang bật. Chỉ có một gói mặc định: bật ở đây thì gói mặc định cũ thành gói trả phí và bị tắt cho tới khi có chu kỳ giá."
                  />
                )}
              />
            </div>
            {isDefault ? (
              <InfoBox>Gói mặc định luôn miễn phí (bậc 0) nên không có chu kỳ giá.</InfoBox>
            ) : (
              <>
                <Field
                  label="Bậc gói"
                  htmlFor="p-tier"
                  required
                  error={errors.tier?.message}
                  hint="Số lớn hơn là gói cao hơn. Mua gói bậc cao hơn là nâng gói, thấp hơn là hạ gói, cùng bậc là đổi gói."
                >
                  <Input id="p-tier" type="number" inputMode="numeric" min={1} max={MAX_TIER} step={1} style={{ maxWidth: 160 }} invalid={Boolean(errors.tier)} {...register('tier')} />
                </Field>
                <PlanPricesEditor control={control} register={register} setValue={setValue} errors={errors} serverError={pricesError} />
              </>
            )}
          </Card>
          <Card icon={Repeat} title="Lượt giải case">
            <Controller
              control={control}
              name="unlimitedCases"
              render={({ field }) => (
                <OptionBox
                  checked={field.value}
                  onChange={(on) => field.onChange(on)}
                  label="Không giới hạn lượt giải"
                  description="Bỏ tích để giới hạn số lượt giải case của người dùng gói này"
                />
              )}
            />
            <FormRow>
              <Field label="Số lượt giải" htmlFor="p-case-limit" required={!unlimitedCases} error={errors.caseLimit?.message}>
                <Input
                  id="p-case-limit"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_CASE_LIMIT}
                  step={1}
                  suffix="lượt"
                  disabled={unlimitedCases}
                  placeholder={unlimitedCases ? 'Không giới hạn' : 'Vd: 20'}
                  invalid={Boolean(errors.caseLimit)}
                  {...register('caseLimit')}
                />
              </Field>
              <Field label="Chu kỳ" htmlFor="p-case-period" error={errors.caseLimitPeriod?.message}>
                <Controller
                  control={control}
                  name="caseLimitPeriod"
                  render={({ field }) => (
                    <Select
                      id="p-case-period"
                      value={field.value}
                      onChange={field.onChange}
                      options={CASE_LIMIT_PERIODS}
                      disabled={unlimitedCases}
                      invalid={Boolean(errors.caseLimitPeriod)}
                    />
                  )}
                />
              </Field>
            </FormRow>
          </Card>
          <Card icon={ListChecks} title="Quyền lợi hiển thị">
            <Field
              label="Quyền lợi"
              htmlFor="p-features"
              error={errors.features?.message}
              hint={`Mỗi dòng một quyền lợi, hiện thành danh sách tích trên trang Bảng giá (tối đa ${MAX_FEATURES} dòng)`}
            >
              <Textarea
                id="p-features"
                rows={5}
                placeholder={'Mở khoá toàn bộ case Premium\nGiải case nhóm cùng Đồng Gà'}
                invalid={Boolean(errors.features)}
                {...register('features')}
              />
            </Field>
            <Field label="Quyền lợi (tiếng Anh)" htmlFor="p-features-en" error={errors.featuresEn?.message} hint="Để trống thì dùng bản tiếng Việt">
              <Textarea
                id="p-features-en"
                rows={5}
                placeholder={'Unlock every Premium case\nSolve team cases with teammates'}
                invalid={Boolean(errors.featuresEn)}
                {...register('featuresEn')}
              />
            </Field>
          </Card>
        </div>
        <aside className="case-side">
          <Card icon={Eye} title="Hiển thị">
            <Controller
              control={control}
              name="isActive"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onChange={field.onChange}
                  disabled={isDefault}
                  label="Đang bật"
                  description={isDefault ? 'Gói mặc định luôn bật' : 'Tắt để ẩn gói khỏi trang Bảng giá; người đã mua vẫn dùng tới hết hạn'}
                />
              )}
            />
            <Controller
              control={control}
              name="isHighlighted"
              render={({ field }) => (
                <Switch checked={field.value} onChange={field.onChange} label="Nổi bật" description="Gắn nhãn đề xuất và làm nổi thẻ gói trên trang Bảng giá" />
              )}
            />
            <Field label="Thứ tự" htmlFor="p-sort" error={errors.sortOrder?.message} hint="Số nhỏ đứng trước trên trang Bảng giá">
              <Input id="p-sort" type="number" inputMode="numeric" min={0} step={1} style={{ maxWidth: 160 }} invalid={Boolean(errors.sortOrder)} {...register('sortOrder')} />
            </Field>
          </Card>
          <Card icon={KeyRound} title="Quyền của gói">
            <Controller
              control={control}
              name="permissions"
              render={({ field }) => (
                <div>
                  {permissions.length === 0 ? (
                    <InfoBox>Đang tải danh sách quyền…</InfoBox>
                  ) : (
                    permissions.map((p) => (
                      <OptionBox
                        key={p.code}
                        checked={field.value.includes(p.code)}
                        onChange={(on) => field.onChange(on ? [...field.value, p.code] : field.value.filter((c) => c !== p.code))}
                        label={p.label}
                        description={<span className="mono">{p.code}</span>}
                      />
                    ))
                  )}
                  {/* Quyền cũ không còn trong danh mục: vẫn hiện để bỏ tích được */}
                  {field.value
                    .filter((c) => !permissions.some((p) => p.code === c))
                    .map((c) => (
                      <OptionBox key={c} checked onChange={() => field.onChange(field.value.filter((x) => x !== c))} label={c} description="Quyền không còn trong danh mục" />
                    ))}
                  {errors.permissions?.message && (
                    <div className="field-error" style={{ marginBottom: 14 }}>
                      {errors.permissions.message}
                    </div>
                  )}
                </div>
              )}
            />
          </Card>
        </aside>
        <SaveBar dirty={isDirty} isNew={!isEdit}>
          <Button variant="primary" type="submit" icon={Check} loading={mutation.isPending}>
            {isEdit ? 'Lưu thay đổi' : 'Thêm gói'}
          </Button>
        </SaveBar>
      </form>
      <LeaveGuard dirty={isDirty} canLeave={() => allowLeave.current} what="gói này" />
    </>
  )
}
