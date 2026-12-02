import { useState, type ReactNode } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftRight, Check, Landmark, MessageCircleQuestion, ReceiptText, ServerCog, Webhook } from 'lucide-react'
import { billingSettingsApi, errorMessage } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Field,
  FormRow,
  InfoBox,
  Input,
  LeaveGuard,
  Loading,
  PageHeader,
  SaveBar,
  Select,
  Switch,
  Textarea,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { applyServerErrors } from '@/lib/forms'
import { queryKeys } from '@/lib/queryClient'
import type { BillingSettings, BillingSettingsInput, ChangePolicy } from '@/types'
import { formatVnd } from '@/utils/format'
import { BANKS } from './banks'
import '@/styles/billing.css'

const MANUAL = 'manual'
const MAX_SUPPORT = 500

const schema = z
  .object({
    changePolicy: z.enum(['prorate', 'reset']),
    allowDowngrade: z.boolean(),
    allowRenew: z.boolean(),
    bankBin: z.string().trim(),
    bankName: z.string().trim().max(100, 'Tối đa 100 ký tự'),
    bankAccountNo: z.string().transform((v) => v.replace(/\s+/g, '')),
    bankAccountName: z.string().trim().max(100, 'Tối đa 100 ký tự'),
    transferPrefix: z
      .string()
      .trim()
      .regex(/^[A-Z0-9]{1,10}$/, 'Gồm 1–10 ký tự A-Z, 0-9, không dấu, không khoảng trắng'),
    supportText: z.string().trim().max(MAX_SUPPORT, `Tối đa ${MAX_SUPPORT} ký tự`),
    supportTextEn: z.string().trim().max(MAX_SUPPORT, `Tối đa ${MAX_SUPPORT} ký tự`),
  })
  .superRefine((v, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
    // Thông tin ngân hàng: để trống cả hoặc nhập đủ, thiếu một ô thì không tạo được QR thật
    if (!v.bankBin && !v.bankName && !v.bankAccountNo && !v.bankAccountName) return
    if (!v.bankBin) issue('bankBin', 'Chọn ngân hàng hoặc nhập mã BIN')
    else if (!/^\d{6}$/.test(v.bankBin)) issue('bankBin', 'Mã BIN gồm đúng 6 chữ số')
    if (!v.bankName) issue('bankName', 'Nhập tên ngân hàng')
    if (!v.bankAccountNo) issue('bankAccountNo', 'Nhập số tài khoản')
    else if (!/^[A-Za-z0-9]{4,19}$/.test(v.bankAccountNo)) issue('bankAccountNo', 'Gồm 4–19 chữ số hoặc chữ cái')
    if (!v.bankAccountName) issue('bankAccountName', 'Nhập tên chủ tài khoản')
  })
type FormValues = z.infer<typeof schema>

const FIELDS = [
  'changePolicy',
  'allowDowngrade',
  'allowRenew',
  'bankBin',
  'bankName',
  'bankAccountNo',
  'bankAccountName',
  'transferPrefix',
  'supportText',
  'supportTextEn',
] as const

const toValues = (s: BillingSettings): FormValues => ({
  changePolicy: s.changePolicy,
  allowDowngrade: s.allowDowngrade,
  allowRenew: s.allowRenew,
  bankBin: s.bankBin ?? '',
  bankName: s.bankName ?? '',
  bankAccountNo: s.bankAccountNo ?? '',
  bankAccountName: s.bankAccountName ?? '',
  transferPrefix: s.transferPrefix,
  supportText: s.supportText ?? '',
  supportTextEn: s.supportTextEn ?? '',
})

const toInput = (v: FormValues): BillingSettingsInput => ({
  ...v,
  bankBin: v.bankBin || null,
  bankName: v.bankName || null,
  bankAccountNo: v.bankAccountNo || null,
  bankAccountName: v.bankAccountName || null,
  supportText: v.supportText || null,
  supportTextEn: v.supportTextEn || null,
})

/** "5 phút", "1 phút 30 giây" */
function formatTtl(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return [m > 0 && `${m} phút`, (s > 0 || m === 0) && `${s} giây`].filter(Boolean).join(' ')
}

/** Ví dụ chung cho hai chính sách: gói 99.000 ₫ / 30 ngày, đã dùng 10 ngày, nâng lên gói 199.000 ₫ */
const EX = { paid: 99_000, next: 199_000, days: 30, used: 10 }
const EX_CREDIT = Math.floor((EX.paid * (EX.days - EX.used)) / EX.days)

const POLICIES: { value: ChangePolicy; title: string; text: string; example: ReactNode }[] = [
  {
    value: 'prorate',
    title: 'Khấu trừ phần chưa dùng',
    text: 'Giá trị còn lại của số tiền khách đã thực trả được trừ vào đơn mới. Khách chỉ trả phần chênh lệch. Gói được cấp tay không có giá trị khấu trừ.',
    example: (
      <>
        Ví dụ: gói cũ {formatVnd(EX.paid)} / {EX.days} ngày, đã dùng {EX.used} ngày, còn {EX.days - EX.used} ngày. Đổi sang gói {formatVnd(EX.next)}: khấu trừ{' '}
        {formatVnd(EX_CREDIT)}, khách trả <b>{formatVnd(EX.next - EX_CREDIT)}</b>. Gói mới tính từ hôm nay.
      </>
    ),
  },
  {
    value: 'reset',
    title: 'Bắt đầu lại, không khấu trừ',
    text: 'Khách trả đủ giá gói mới. Số ngày còn lại của gói cũ bị bỏ, trang thanh toán báo rõ số ngày mất trước khi khách trả tiền.',
    example: (
      <>
        Ví dụ: cùng tình huống trên, khách trả đủ <b>{formatVnd(EX.next)}</b> và mất {EX.days - EX.used} ngày còn lại của gói cũ. Gói mới tính từ hôm nay.
      </>
    ),
  },
]

/** Cấu hình thanh toán: tài khoản nhận tiền, chính sách đổi gói, hướng dẫn hỗ trợ (chỉ admin) */
export function BillingSettingsPage() {
  const query = useQuery({ queryKey: queryKeys.billingSettings, queryFn: billingSettingsApi.get })
  if (query.isPending) return <Loading />
  if (!query.data)
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </Card>
    )
  return <SettingsForm settings={query.data} />
}

function SettingsForm({ settings }: { settings: BillingSettings }) {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(settings) })
  const [bin, bankName, accountNo, accountName, prefix] = useWatch({
    control,
    name: ['bankBin', 'bankName', 'bankAccountNo', 'bankAccountName', 'transferPrefix'],
  })
  // BIN lạ (nhập tay) hoặc người dùng chọn "Ngân hàng khác"
  const [manual, setManual] = useState(() => Boolean(settings.bankBin && !BANKS.some((b) => b.bin === settings.bankBin)))
  const bankComplete = Boolean(bin && bankName && accountNo && accountName)

  const mutation = useMutation({
    mutationFn: (v: FormValues) => billingSettingsApi.save(toInput(v)),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.billingSettings, saved)
      reset(toValues(saved))
      toast.success('Đã lưu cấu hình thanh toán')
    },
    onError: (err) => {
      if (applyServerErrors(err, setError, FIELDS)) toast.error('Kiểm tra lại các trường được đánh dấu đỏ')
      else toast.error(errorMessage(err))
    },
  })

  const chooseBank = (v: string) => {
    const opts = { shouldDirty: true, shouldValidate: Boolean(errors.bankBin || errors.bankName) }
    setManual(v === MANUAL)
    if (v === MANUAL) return
    const bank = BANKS.find((b) => b.bin === v)
    setValue('bankBin', bank?.bin ?? '', opts)
    setValue('bankName', bank?.name ?? '', opts)
  }
  const clearBank = () => {
    setManual(false)
    for (const f of ['bankBin', 'bankName', 'bankAccountNo', 'bankAccountName'] as const) setValue(f, '', { shouldDirty: true, shouldValidate: true })
  }

  const prefixField = register('transferPrefix')
  const nameField = register('bankAccountName')

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }]}
        title="Cấu hình thanh toán"
        subtitle="Tài khoản nhận chuyển khoản, quy tắc gia hạn và đổi gói, hướng dẫn hiện ở trang thanh toán trên web"
        actions={
          <>
            <HistoryButton entityType="billing_settings" />
            <Button icon={Webhook} onClick={() => navigate('/billing-settings/sepay')}>
              Cổng SePay
            </Button>
            <Button icon={ReceiptText} onClick={() => navigate('/orders')}>
              Xem đơn hàng
            </Button>
          </>
        }
      />
      <form
        className="case-editor"
        noValidate
        autoComplete="off"
        onSubmit={handleSubmit(
          (v) => (isDirty ? mutation.mutate(v) : undefined),
          () => toast.error('Kiểm tra lại các trường được đánh dấu đỏ'),
        )}
      >
        <div className="case-main">
          <Card
            icon={Landmark}
            title="Tài khoản nhận tiền"
            subtitle="Dùng để tạo mã VietQR cho khách chuyển khoản"
            actions={bankComplete ? <Badge tone="green">Đủ thông tin</Badge> : <Badge tone="yellow">Chưa đủ thông tin</Badge>}
          >
            <Field
              label="Ngân hàng"
              htmlFor="b-bank"
              error={manual ? undefined : errors.bankBin?.message}
              hint="Gõ để tìm theo tên hoặc mã BIN. Không có trong danh sách thì chọn “Ngân hàng khác”."
            >
              <Select
                id="b-bank"
                searchable
                value={manual ? MANUAL : bin}
                onChange={chooseBank}
                placeholder="Chọn ngân hàng"
                invalid={!manual && Boolean(errors.bankBin)}
                options={[
                  ...BANKS.map((b) => ({ value: b.bin, label: b.name, description: `${b.fullName} · BIN ${b.bin}` })),
                  { value: MANUAL, label: 'Ngân hàng khác (nhập tay)', description: 'Tự nhập mã BIN và tên ngân hàng' },
                ]}
              />
            </Field>
            {manual && (
              <FormRow>
                <Field label="Mã BIN" htmlFor="b-bin" required error={errors.bankBin?.message} hint="6 chữ số do NAPAS cấp, tra trên trang của ngân hàng">
                  <Input id="b-bin" className="mono" inputMode="numeric" maxLength={6} placeholder="Vd: 970436" invalid={Boolean(errors.bankBin)} {...register('bankBin')} />
                </Field>
                <Field label="Tên ngân hàng" htmlFor="b-bank-name" required error={errors.bankName?.message} hint="Hiện cho khách ở trang thanh toán">
                  <Input id="b-bank-name" placeholder="Vd: Vietcombank" invalid={Boolean(errors.bankName)} {...register('bankName')} />
                </Field>
              </FormRow>
            )}
            <FormRow>
              <Field label="Số tài khoản" htmlFor="b-no" error={errors.bankAccountNo?.message} hint="Kiểm tra kỹ: sai số là tiền về tài khoản khác">
                <Input id="b-no" className="mono" inputMode="text" maxLength={30} placeholder="Vd: 0123456789" invalid={Boolean(errors.bankAccountNo)} {...register('bankAccountNo')} />
              </Field>
              <Field label="Tên chủ tài khoản" htmlFor="b-name" error={errors.bankAccountName?.message} hint="Viết hoa không dấu như trên thẻ">
                <Input
                  id="b-name"
                  placeholder="Vd: CONG TY CACE"
                  invalid={Boolean(errors.bankAccountName)}
                  {...nameField}
                  onChange={(e) => {
                    e.target.value = e.target.value.toUpperCase()
                    return nameField.onChange(e)
                  }}
                />
              </Field>
            </FormRow>
            <Field
              label="Tiền tố nội dung chuyển khoản"
              htmlFor="b-prefix"
              required
              error={errors.transferPrefix?.message}
              hint={
                <>
                  Đứng đầu nội dung chuyển khoản để nhận ra tiền của CACE trong sao kê, vd <span className="mono">{prefix || 'CACE'} 7F3K9Q</span>. Chỉ A-Z và 0-9.
                </>
              }
            >
              <Input
                id="b-prefix"
                className="mono"
                maxLength={10}
                style={{ maxWidth: 220 }}
                invalid={Boolean(errors.transferPrefix)}
                {...prefixField}
                onChange={(e) => {
                  e.target.value = e.target.value.toUpperCase().replace(/\s+/g, '')
                  return prefixField.onChange(e)
                }}
              />
            </Field>
            {(bin || bankName || accountNo || accountName) && (
              <Button variant="danger-ghost" size="sm" onClick={clearBank}>
                Xoá thông tin ngân hàng
              </Button>
            )}
            {settings.testMode ? (
              <InfoBox>Đang ở chế độ thử: khách nhận mã QR giả không chuyển tiền được, kể cả khi đã nhập đủ tài khoản ở đây.</InfoBox>
            ) : (
              !bankComplete && <InfoBox>Chưa đủ thông tin ngân hàng nên khách nhận mã QR giả, không chuyển tiền được. Nhập đủ bốn ô để bật VietQR thật.</InfoBox>
            )}
          </Card>

          <Card icon={ArrowLeftRight} title="Gia hạn và đổi gói" subtitle="Áp dụng cho các đơn tạo sau khi lưu">
            <Controller
              control={control}
              name="changePolicy"
              render={({ field }) => (
                <div className="policy-options" role="radiogroup" aria-label="Chính sách đổi gói">
                  {POLICIES.map((p) => (
                    <label key={p.value} className={field.value === p.value ? 'policy-option active' : 'policy-option'}>
                      <input type="radio" name="b-policy" checked={field.value === p.value} onChange={() => field.onChange(p.value)} />
                      <div>
                        <b>{p.title}</b>
                        <p>{p.text}</p>
                        <div className="policy-example">{p.example}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            />
            {errors.changePolicy?.message && <div className="field-error">{errors.changePolicy.message}</div>}
            <div className="billing-switches">
              <Controller
                control={control}
                name="allowRenew"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Cho phép gia hạn"
                    description="Khách mua lại gói đang dùng khi còn hạn (bất kỳ chu kỳ nào): thời gian mới cộng nối tiếp vào hạn hiện tại. Tắt thì phải chờ hết hạn mới mua lại."
                  />
                )}
              />
              <Controller
                control={control}
                name="allowDowngrade"
                render={({ field }) => (
                  <Switch
                    checked={field.value}
                    onChange={field.onChange}
                    label="Cho phép hạ gói"
                    description="Khách đang dùng gói bậc cao được mua gói bậc thấp hơn khi còn hạn, tính tiền theo chính sách đổi gói ở trên. Tắt thì phải chờ hết hạn."
                  />
                )}
              />
            </div>
          </Card>

          <Card icon={MessageCircleQuestion} title="Hướng dẫn hỗ trợ" subtitle="Hiện dưới mã QR và khi thanh toán thất bại">
            <Field label="Nội dung" htmlFor="b-support" error={errors.supportText?.message} hint="Cách liên hệ khi đã chuyển tiền mà gói chưa kích hoạt. Để trống thì không hiện.">
              <Textarea
                id="b-support"
                rows={4}
                placeholder="Vd: Đã chuyển tiền mà chưa thấy gói? Gửi ảnh giao dịch về hotro@cace.vn, CACE xử lý trong 24 giờ."
                invalid={Boolean(errors.supportText)}
                {...register('supportText')}
              />
            </Field>
            <Field label="Nội dung (tiếng Anh)" htmlFor="b-support-en" error={errors.supportTextEn?.message} hint="Hiện khi người xem chọn EN; để trống thì dùng bản tiếng Việt">
              <Textarea
                id="b-support-en"
                rows={4}
                placeholder="E.g. Paid but your plan is not active yet? Email hotro@cace.vn with your receipt."
                invalid={Boolean(errors.supportTextEn)}
                {...register('supportTextEn')}
              />
            </Field>
          </Card>
        </div>

        <aside className="case-side">
          <Card icon={ServerCog} title="Cấu hình máy chủ" subtitle="Chỉ xem">
            <dl className="env-list">
              <div>
                <dt>Thời gian sống của mã QR</dt>
                <dd>
                  {formatTtl(settings.qrTtlSeconds)} <span className="code-tag">PAYMENT_QR_TTL</span>
                </dd>
              </div>
              <div>
                <dt>Chế độ thử</dt>
                <dd>
                  {settings.testMode ? <Badge tone="yellow">Đang bật</Badge> : <Badge tone="green">Đang tắt</Badge>}
                  <span className="code-tag">PAYMENT_TEST_MODE</span>
                </dd>
              </div>
            </dl>
            <p className="env-note">
              Hai mục này đặt bằng biến môi trường của API, đổi xong phải khởi động lại API. Chế độ thử cho phép giả lập kết quả thanh toán, không bật trên môi trường thật.
            </p>
          </Card>
        </aside>

        <SaveBar dirty={isDirty}>
          <Button variant="primary" type="submit" icon={Check} loading={mutation.isPending}>
            Lưu cấu hình
          </Button>
        </SaveBar>
      </form>
      <LeaveGuard dirty={isDirty} what="cấu hình thanh toán" />
    </>
  )
}
