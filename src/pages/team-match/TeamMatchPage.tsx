import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ListChecks, RotateCcw, Save, SlidersHorizontal, Timer } from 'lucide-react'
import { errorMessage, teamMatchApi } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Button, Card, ErrorState, Field, FormRow, InfoBox, Input, LeaveGuard, Loading, OptionBox, PageHeader, SaveBar, Switch } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { useTaxonomiesQuery } from '@/hooks/queries'
import { queryKeys } from '@/lib/queryClient'
import type { TeamMatchPrefKey, TeamMatchSettings } from '@/types'

const SIZES = [2, 3, 4, 5]
const PREFS: { key: TeamMatchPrefKey; title: string; note: string }[] = [
  { key: 'field', title: 'Lĩnh vực case', note: 'Người học chọn một lĩnh vực' },
  { key: 'size', title: 'Quy mô đội', note: 'Người học chọn một hoặc nhiều quy mô' },
  { key: 'difficulty', title: 'Độ khó', note: 'Người học chọn một mức' },
]

type NumKey = 'minLevel' | 'confirmSeconds' | 'leaderHours' | 'submitHours'
const NUMBERS: { key: NumKey; label: string; hint: string; suffix: string; min: number; max: number }[] = [
  { key: 'minLevel', label: 'Level tối thiểu', hint: 'Dưới mức này không ghép nhóm được', suffix: 'level', min: 1, max: 100 },
  { key: 'confirmSeconds', label: 'Thời gian xác nhận', hint: 'Không bấm kịp thì rời nhóm', suffix: 'giây', min: 5, max: 120 },
  { key: 'leaderHours', label: 'Hạn chọn nhóm trưởng', hint: 'Tính từ lúc ghép xong', suffix: 'giờ', min: 1, max: 168 },
  { key: 'submitHours', label: 'Hạn nộp bài', hint: 'Tính từ lúc có nhóm trưởng', suffix: 'giờ', min: 1, max: 720 },
]

/** Cấu hình ghép nhóm giải case (trang Rèn luyện → Giải bài theo nhóm). Chỉ admin. */
export function TeamMatchPage() {
  const query = useQuery({ queryKey: queryKeys.teamMatch, queryFn: teamMatchApi.get })
  if (query.isPending) return <Loading />
  if (!query.data)
    return (
      <Card>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </Card>
    )
  return <SettingsForm key={JSON.stringify(query.data)} initial={query.data} />
}

function SettingsForm({ initial }: { initial: TeamMatchSettings }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const taxonomies = useTaxonomiesQuery('field')
  const [form, setForm] = useState(initial)
  const [nums, setNums] = useState(() => Object.fromEntries(NUMBERS.map((n) => [n.key, String(initial[n.key])])) as Record<NumKey, string>)

  const value: TeamMatchSettings = { ...form, ...(Object.fromEntries(NUMBERS.map((n) => [n.key, Number(nums[n.key])])) as Record<NumKey, number>) }
  const dirty = JSON.stringify(value) !== JSON.stringify(initial)
  const badNumber = (n: (typeof NUMBERS)[number]) => {
    const v = Number(nums[n.key])
    return nums[n.key].trim() === '' || !Number.isInteger(v) || v < n.min || v > n.max
  }
  const errors = [
    ...NUMBERS.filter(badNumber).map((n) => `${n.label}: số nguyên từ ${n.min} đến ${n.max}`),
    ...(form.sizes.length ? [] : ['Chọn ít nhất một quy mô đội']),
    ...(form.difficulties.some((d) => d.enabled) ? [] : ['Bật ít nhất một độ khó']),
    ...(PREFS.some((p) => !form.fields[p.key].label.trim() || !form.fields[p.key].labelEn.trim()) ? ['Nhập tên cho mọi trường (cả tiếng Anh)'] : []),
    ...(form.difficulties.some((d) => !d.label.trim() || !d.labelEn.trim()) ? ['Nhập tên cho mọi độ khó (cả tiếng Anh)'] : []),
  ]

  const save = useMutation({
    mutationFn: () => teamMatchApi.save(value),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.teamMatch, saved)
      toast.success('Đã lưu cấu hình ghép nhóm')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  const setField = (key: TeamMatchPrefKey, patch: Partial<TeamMatchSettings['fields']['field']>) =>
    setForm((f) => ({ ...f, fields: { ...f.fields, [key]: { ...f.fields[key], ...patch } } }))
  const setDifficulty = (v: string, patch: Partial<TeamMatchSettings['difficulties'][number]>) =>
    setForm((f) => ({ ...f, difficulties: f.difficulties.map((d) => (d.value === v ? { ...d, ...patch } : d)) }))
  const toggle = <T,>(list: T[], item: T, on: boolean) => (on ? [...list, item] : list.filter((x) => x !== item))

  const text = (id: string, label: string, v: string, max: number, onChange: (v: string) => void, required = false) => (
    <Field label={label} htmlFor={id} required={required}>
      <Input id={id} value={v} maxLength={max} invalid={required && !v.trim()} onChange={(e) => onChange(e.target.value)} />
    </Field>
  )

  const activeFields = (taxonomies.data ?? []).filter((t) => t.isActive)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Hệ thống' }]}
        title="Ghép nhóm giải case"
        subtitle="Trường thông tin ở màn chọn nguyện vọng, luật ghép và các mốc thời gian của nhóm"
        actions={<HistoryButton entityType="team_match_settings" />}
      />
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (errors.length) toast.error(errors[0])
          else if (dirty) save.mutate()
        }}
      >
        <div className="case-main">
        <Card icon={Timer} title="Luật ghép và thời gian" subtitle="Áp dụng cho các nhóm ghép sau khi lưu">
          <Switch checked={form.enabled} onChange={(enabled) => setForm((f) => ({ ...f, enabled }))} label="Cho phép ghép nhóm" description="Tắt thì không ai vào hàng chờ mới; nhóm đang có vẫn chạy tiếp" />
          <FormRow>
            {NUMBERS.slice(0, 2).map((n) => (
              <Field key={n.key} label={n.label} htmlFor={`tm-${n.key}`} hint={n.hint} error={badNumber(n) ? `Số nguyên từ ${n.min} đến ${n.max}` : undefined}>
                <Input id={`tm-${n.key}`} type="number" inputMode="numeric" min={n.min} max={n.max} suffix={n.suffix} invalid={badNumber(n)} value={nums[n.key]} onChange={(e) => setNums((s) => ({ ...s, [n.key]: e.target.value }))} />
              </Field>
            ))}
          </FormRow>
          <FormRow>
            {NUMBERS.slice(2).map((n) => (
              <Field key={n.key} label={n.label} htmlFor={`tm-${n.key}`} hint={n.hint} error={badNumber(n) ? `Số nguyên từ ${n.min} đến ${n.max}` : undefined}>
                <Input id={`tm-${n.key}`} type="number" inputMode="numeric" min={n.min} max={n.max} suffix={n.suffix} invalid={badNumber(n)} value={nums[n.key]} onChange={(e) => setNums((s) => ({ ...s, [n.key]: e.target.value }))} />
              </Field>
            ))}
          </FormRow>
          <InfoBox>
            Từ level tối thiểu tới Level 9 ghép chung với nhau; từ Level 10 chỉ ghép người <b>cùng level</b>. Khi nhóm trưởng mở bài, đồng hồ làm bài theo số phút
            của case vẫn chạy nhưng không vượt quá hạn nộp của nhóm.
          </InfoBox>
        </Card>

        {PREFS.map((p) => {
          const c = form.fields[p.key]
          return (
            <Card key={p.key} icon={p.key === 'field' ? ListChecks : SlidersHorizontal} title={c.label || p.title} subtitle={p.note}>
              <FormRow>
                <OptionBox checked={c.visible} onChange={(visible) => setField(p.key, { visible })} label="Hiện trường này" description="Ẩn = ghép với mọi giá trị" />
                <OptionBox checked={c.required} disabled={!c.visible} onChange={(required) => setField(p.key, { required })} label="Bắt buộc chọn" description="Không bắt buộc và bỏ trống = nhận mọi giá trị" />
              </FormRow>
              <FormRow>
                {text(`tm-${p.key}-label`, 'Tên trường', c.label, 60, (label) => setField(p.key, { label }), true)}
                {text(`tm-${p.key}-label-en`, 'Tên trường (tiếng Anh)', c.labelEn, 60, (labelEn) => setField(p.key, { labelEn }), true)}
              </FormRow>
              <FormRow>
                {text(`tm-${p.key}-hint`, 'Mô tả', c.hint, 160, (hint) => setField(p.key, { hint }))}
                {text(`tm-${p.key}-hint-en`, 'Mô tả (tiếng Anh)', c.hintEn, 160, (hintEn) => setField(p.key, { hintEn }))}
              </FormRow>

              {p.key === 'field' && (
                <Field label="Lĩnh vực được chọn" hint="Không chọn lĩnh vực nào = dùng mọi lĩnh vực đang bật ở Danh mục case">
                  {taxonomies.isError ? (
                    <ErrorState error={taxonomies.error} onRetry={() => taxonomies.refetch()} />
                  ) : (
                    <div className="form-row">
                      {activeFields.map((t) => (
                        <OptionBox
                          key={t.id}
                          checked={form.fieldIds.includes(t.id)}
                          onChange={(on) => setForm((f) => ({ ...f, fieldIds: toggle(f.fieldIds, t.id, on) }))}
                          label={t.name}
                          description={`${t.caseCount} case`}
                        />
                      ))}
                    </div>
                  )}
                </Field>
              )}
              {p.key === 'size' && (
                <Field label="Quy mô được chọn" error={form.sizes.length ? undefined : 'Chọn ít nhất một quy mô'}>
                  <div className="form-row">
                    {SIZES.map((n) => (
                      <OptionBox key={n} checked={form.sizes.includes(n)} onChange={(on) => setForm((f) => ({ ...f, sizes: toggle(f.sizes, n, on).sort((a, b) => a - b) }))} label={`${n} người`} />
                    ))}
                  </div>
                </Field>
              )}
              {p.key === 'difficulty' &&
                form.difficulties.map((d) => (
                  <div key={d.value}>
                    <OptionBox checked={d.enabled} onChange={(enabled) => setDifficulty(d.value, { enabled })} label={`Cho chọn mức “${d.label || d.value}”`} />
                    <FormRow>
                      {text(`tm-d-${d.value}`, 'Tên mức', d.label, 40, (label) => setDifficulty(d.value, { label }), true)}
                      {text(`tm-d-${d.value}-en`, 'Tên mức (tiếng Anh)', d.labelEn, 40, (labelEn) => setDifficulty(d.value, { labelEn }), true)}
                    </FormRow>
                    <FormRow>
                      {text(`tm-d-${d.value}-hint`, 'Mô tả', d.hint, 120, (hint) => setDifficulty(d.value, { hint }))}
                      {text(`tm-d-${d.value}-hint-en`, 'Mô tả (tiếng Anh)', d.hintEn, 120, (hintEn) => setDifficulty(d.value, { hintEn }))}
                    </FormRow>
                  </div>
                ))}
            </Card>
          )
        })}

        </div>
        <SaveBar dirty={dirty}>
          <Button
            icon={RotateCcw}
            disabled={!dirty || save.isPending}
            onClick={() => {
              setForm(initial)
              setNums(Object.fromEntries(NUMBERS.map((n) => [n.key, String(initial[n.key])])) as Record<NumKey, string>)
            }}
          >
            Hoàn tác
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={save.isPending} disabled={!dirty}>
            Lưu cấu hình
          </Button>
        </SaveBar>
      </form>
      <LeaveGuard dirty={dirty} canLeave={() => save.isPending} what="cấu hình ghép nhóm" />
    </>
  )
}
