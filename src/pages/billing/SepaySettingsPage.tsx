import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ArrowDownToLine, Check, ClipboardList, Copy, KeyRound, PlugZap, Power } from 'lucide-react'
import { ApiError, errorMessage, sepayApi } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Badge, Button, Card, ErrorBox, ErrorState, Field, InfoBox, Input, LeaveGuard, Loading, PageHeader, SaveBar, Select, Switch } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import type { SepayAuth, SepaySettings } from '@/types'
import { formatDateTime } from '@/utils/format'
import '@/styles/billing.css'

const AUTH_OPTIONS: { value: SepayAuth; label: string; description: string }[] = [
  { value: 'hmac', label: 'HMAC-SHA256 (khuyên dùng)', description: 'SePay ký từng bản tin bằng Secret Key' },
  { value: 'apikey', label: 'API Key', description: 'SePay gửi kèm khoá cố định' },
]
const MAX_LATE = 10_080

/** Cổng SePay: tự xác nhận đơn khi tiền về (chỉ admin) */
export function SepaySettingsPage() {
  const query = useQuery({ queryKey: queryKeys.sepaySettings, queryFn: sepayApi.get })
  if (query.isPending) return <Loading />
  if (!query.data)
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </Card>
    )
  return <SepayForm settings={query.data} />
}

const toForm = (s: SepaySettings) => ({ enabled: s.enabled, auth: s.auth, lateMinutes: String(s.lateMinutes), webhookSecret: '', apiToken: '' })

function SepayForm({ settings }: { settings: SepaySettings }) {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [base, setBase] = useState(() => toForm(settings))
  const [form, setForm] = useState(base)
  const [error, setError] = useState<string | null>(null)
  const dirty = JSON.stringify(form) !== JSON.stringify(base)
  const set = (patch: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...patch }))
    setError(null)
  }
  const late = Number(form.lateMinutes)
  const lateError = /^\d+$/.test(form.lateMinutes.trim()) && late <= MAX_LATE ? undefined : `Nhập số phút từ 0 đến ${MAX_LATE}`

  const save = useMutation({
    mutationFn: () => sepayApi.save({ enabled: form.enabled, auth: form.auth, lateMinutes: late, webhookSecret: form.webhookSecret.trim(), apiToken: form.apiToken.trim() }),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.sepaySettings, saved)
      const next = toForm(saved)
      setBase(next)
      setForm(next)
      toast.success('Đã lưu cấu hình SePay')
    },
    onError: (err) => setError(err instanceof ApiError ? errorMessage(err) : 'Không lưu được, thử lại.'),
  })
  const check = useMutation({
    mutationFn: sepayApi.check,
    onSuccess: (r) => (r.ok ? toast.success(r.message) : toast.error(r.message)),
    onError: (err) => toast.error(errorMessage(err)),
  })
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(settings.webhookUrl)
      toast.success('Đã sao chép địa chỉ webhook')
    } catch {
      toast.error('Không sao chép được, chọn và chép tay địa chỉ')
    }
  }
  const local = /\/\/(localhost|127\.)/.test(settings.webhookUrl)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }, { label: 'Cấu hình thanh toán', to: '/billing-settings' }]}
        title="Cổng SePay"
        subtitle="Khách chuyển khoản đúng nội dung và số tiền thì đơn tự xác nhận, gói được kích hoạt ngay"
        actions={
          <>
            <HistoryButton entityType="billing_settings" />
            <Button icon={ArrowDownToLine} onClick={() => navigate('/bank-transactions')}>
              Giao dịch ngân hàng
            </Button>
          </>
        }
      />
      <form
        className="case-editor"
        noValidate
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault()
          if (lateError) return toast.error(lateError)
          if (dirty) save.mutate()
        }}
      >
        <div className="case-main">
          {error && <ErrorBox>{error}</ErrorBox>}
          <Card icon={Power} title="Trạng thái" actions={settings.enabled ? <Badge tone="green">Đang bật</Badge> : <Badge tone="gray">Đang tắt</Badge>}>
            <Switch
              checked={form.enabled}
              onChange={(enabled) => set({ enabled })}
              label="Tự xác nhận đơn bằng SePay"
              description="Tắt thì khách vẫn thấy QR, admin xác nhận tay ở trang Đơn hàng."
            />
            {!settings.enabled && settings.missing.length > 0 && <InfoBox>{`Để bật cần: ${settings.missing.join('; ')}.`}</InfoBox>}
            {settings.sandbox && (
              <InfoBox>
                Máy chủ đang ở chế độ thử nên dùng môi trường Test của SePay: tạo webhook và token trong Test mode, dùng “Mô phỏng giao dịch” để thử. Token thật không chạy ở đây.
              </InfoBox>
            )}
            <div className="mt16">
              <Field
                label="Nhận tiền muộn (phút)"
                htmlFor="sp-late"
                error={lateError}
                hint="Khách chuyển sau khi mã hết hạn trong khoảng này thì vẫn tự kích hoạt. Muộn hơn thì vào danh sách cần xử lý."
              >
                <Input id="sp-late" type="number" min={0} max={MAX_LATE} suffix="phút" style={{ maxWidth: 220 }} invalid={Boolean(lateError)} value={form.lateMinutes} onChange={(e) => set({ lateMinutes: e.target.value })} />
              </Field>
            </div>
          </Card>

          <Card icon={KeyRound} title="Khoá kết nối" subtitle="Lưu dạng mã hoá, không hiện lại sau khi lưu">
            {!settings.canStoreSecrets && <ErrorBox>Máy chủ chưa có biến PAYMENT_SECRET_KEY nên chưa lưu được khoá. Nhờ kỹ thuật thêm rồi khởi động lại API và worker.</ErrorBox>}
            <Field label="Cách xác thực webhook" htmlFor="sp-auth" hint="Chọn giống mục Xác thực khi tạo webhook trong SePay">
              <Select id="sp-auth" searchable={false} value={form.auth} options={AUTH_OPTIONS} onChange={(v) => set({ auth: v as SepayAuth })} />
            </Field>
            <Field
              label={form.auth === 'hmac' ? 'Secret Key của webhook' : 'API Key của webhook'}
              htmlFor="sp-secret"
              required={!settings.hasWebhookSecret}
              hint={settings.hasWebhookSecret ? 'Đã lưu. Để trống nếu không đổi; đổi cách xác thực thì nhập khoá mới.' : 'SePay chỉ hiện khoá một lần lúc tạo webhook'}
            >
              <Input id="sp-secret" type="password" autoComplete="new-password" placeholder={settings.hasWebhookSecret ? '••••••••' : 'Dán khoá vào đây'} value={form.webhookSecret} onChange={(e) => set({ webhookSecret: e.target.value })} />
            </Field>
            <Field
              label="API token (nên có)"
              htmlFor="sp-token"
              hint={`${settings.hasApiToken ? 'Đã lưu. Để trống nếu không đổi. ' : ''}Để mỗi phút quét bù khi webhook bị lỡ.`}
            >
              <Input id="sp-token" type="password" autoComplete="new-password" placeholder={settings.hasApiToken ? '••••••••' : 'Cấu hình Công ty → API Access'} value={form.apiToken} onChange={(e) => set({ apiToken: e.target.value })} />
            </Field>
            <Button icon={PlugZap} disabled={!settings.hasApiToken || Boolean(form.apiToken)} loading={check.isPending} onClick={() => check.mutate()}>
              Kiểm tra kết nối
            </Button>
            {Boolean(form.apiToken) && <p className="field-hint">Lưu token mới trước khi kiểm tra.</p>}
          </Card>
        </div>

        <aside className="case-side">
          <Card icon={ClipboardList} title="Các bước trên SePay">
            <ol className="sepay-steps">
              <li>
                Cấu hình Công ty → Cấu trúc mã thanh toán: thêm tiền tố <b>giống “Tiền tố nội dung chuyển khoản”</b>, hậu tố {settings.codeLength} đến {settings.codeLength} ký tự, kiểu Số và chữ.
              </li>
              <li>
                Webhooks → thêm mới, sự kiện <b>Tiền vào</b>, định dạng <b>application/json</b>, địa chỉ:
                <span className="sepay-url mono">{settings.webhookUrl}</span>
                <Button size="sm" icon={Copy} onClick={copy}>
                  Sao chép
                </Button>
                {local && <span className="sepay-warn">Địa chỉ máy cá nhân, SePay không gọi tới được. Phải dùng máy chủ có tên miền.</span>}
              </li>
              <li>Bật “Tự động gửi lại khi server trả lỗi”, chọn kiểu xác thực rồi dán khoá vào ô bên cạnh.</li>
              <li>Bật SePay ở đây và lưu.</li>
            </ol>
          </Card>
          <Card title="Tình trạng webhook">
            <dl className="env-list">
              <div>
                <dt>Nhận giao dịch gần nhất</dt>
                <dd>{settings.lastWebhookAt ? formatDateTime(settings.lastWebhookAt) : 'Chưa có'}</dd>
              </div>
              <div>
                <dt>Bị từ chối gần nhất (sai khoá)</dt>
                <dd>{settings.lastRejectedAt ? formatDateTime(settings.lastRejectedAt) : 'Chưa có'}</dd>
              </div>
            </dl>
          </Card>
        </aside>

        <SaveBar dirty={dirty}>
          <Button variant="primary" type="submit" icon={Check} loading={save.isPending}>
            Lưu cấu hình
          </Button>
        </SaveBar>
      </form>
      <LeaveGuard dirty={dirty} what="cấu hình SePay" />
    </>
  )
}
