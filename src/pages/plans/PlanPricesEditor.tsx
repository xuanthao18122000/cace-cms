import { useState } from 'react'
import { Controller, useFieldArray, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from 'react-hook-form'
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, EmptyState, ErrorBox, Field, FormRow, Icon, IconButton, Input, LinkButton, Select, Switch } from '@/components/ui'
import type { PlanInterval } from '@/types'
import { formatVnd } from '@/utils/format'
import { cycleLabel, INTERVAL_OPTIONS, monthlyPrice } from './planLabels'
import { MAX_INTERVAL_COUNT, MAX_PRICES, newRow, type PlanFormValues, type PriceRow } from './planForm'
import '@/styles/billing.css'

interface Props {
  control: Control<PlanFormValues>
  register: UseFormRegister<PlanFormValues>
  setValue: UseFormSetValue<PlanFormValues>
  errors: FieldErrors<PlanFormValues>
  /** Lỗi máy chủ không thuộc ô nào */
  serverError: string | null
}

const QUICK: { label: string; interval: PlanInterval; count: number }[] = [
  { label: '1 tháng', interval: 'month', count: 1 },
  { label: '3 tháng', interval: 'month', count: 3 },
  { label: '6 tháng', interval: 'month', count: 6 },
  { label: '1 năm', interval: 'year', count: 1 },
  { label: 'Trọn đời', interval: 'lifetime', count: 1 },
]

const toCycle = (r: PriceRow) => ({ interval: r.interval, intervalCount: r.interval === 'lifetime' ? 1 : Number(r.intervalCount), price: Number(r.price) })
/** Khoá so trùng: 12 tháng và 1 năm là một */
const cycleKey = (r: PriceRow) => {
  const n = Number(r.intervalCount)
  return r.interval === 'lifetime' ? 'lifetime' : r.interval === 'year' ? `month:${n * 12}` : `${r.interval}:${n}`
}

/** Danh sách chu kỳ giá của gói: thêm / xoá / đổi thứ tự, giá gạch ngang, nhãn, huy hiệu, bật tắt, chọn mặc định */
export function PlanPricesEditor({ control, register, setValue, errors, serverError }: Props) {
  const { fields, append, remove, move } = useFieldArray({ control, name: 'prices', keyName: 'key' })
  const rows = useWatch({ control, name: 'prices' })
  const listError = errors.prices?.root?.message ?? errors.prices?.message

  // Giá tháng làm mốc: chu kỳ 1 tháng đang bật
  const base = rows.find((r) => r.isActive && r.interval === 'month' && Number(r.intervalCount) === 1 && Number(r.price) > 0)
  const basePrice = base ? Number(base.price) : null

  const setDefault = (index: number) =>
    rows.forEach((_, i) => setValue(`prices.${i}.isDefault`, i === index, { shouldDirty: true, shouldValidate: Boolean(listError) }))

  /** Chu kỳ mặc định bị tắt / xoá: chuyển sang chu kỳ đang bật đầu tiên còn lại */
  const moveDefaultFrom = (index: number) => {
    if (!rows[index]?.isDefault) return
    const next = rows.findIndex((r, i) => i !== index && r.isActive)
    if (next >= 0) setDefault(next)
  }

  const onActive = (index: number, on: boolean) => {
    setValue(`prices.${index}.isActive`, on, { shouldDirty: true, shouldValidate: Boolean(listError) })
    if (!on) moveDefaultFrom(index)
    // Bật lại khi không có mặc định hợp lệ nào
    else if (!rows.some((r, i) => i !== index && r.isActive && r.isDefault)) setDefault(index)
  }

  const add = (interval: PlanInterval, count: number) => append(newRow(interval, count, !rows.some((r) => r.isActive && r.isDefault)))
  const full = fields.length >= MAX_PRICES

  return (
    <div className="price-editor">
      {(serverError || listError) && <ErrorBox>{serverError ?? listError}</ErrorBox>}
      {fields.length === 0 && <EmptyState>Chưa có chu kỳ giá. Bấm một nút bên dưới để thêm.</EmptyState>}
      <ol className="price-list">
        {fields.map((f, i) => (
          <PriceRowEditor
            key={f.key}
            index={i}
            total={fields.length}
            row={rows[i] ?? f}
            basePrice={rows[i] === base ? null : basePrice}
            isBase={Boolean(base) && rows[i] === base}
            duplicate={rows.some((r, j) => j !== i && r.isActive && rows[i]?.isActive && cycleKey(r) === cycleKey(rows[i]))}
            control={control}
            register={register}
            setValue={setValue}
            errors={errors}
            onMove={(dir) => move(i, i + dir)}
            onRemove={() => {
              moveDefaultFrom(i)
              remove(i)
            }}
            onDefault={() => setDefault(i)}
            onActive={(on) => onActive(i, on)}
          />
        ))}
      </ol>
      <div className="price-quick">
        <span className="price-quick-label">Thêm nhanh</span>
        {QUICK.map((q) => (
          <Button key={q.label} size="sm" icon={Plus} disabled={full} onClick={() => add(q.interval, q.count)}>
            {q.label}
          </Button>
        ))}
      </div>
      <p className="field-hint">
        Chu kỳ tháng / năm tính theo lịch (31/01 + 1 tháng = cuối tháng 2, giờ Việt Nam). Chu kỳ đã có đơn hàng mà bị xoá ở đây sẽ được tắt thay vì xoá hẳn; người
        đã mua không bị ảnh hưởng.
      </p>
    </div>
  )
}

interface RowProps extends Omit<Props, 'serverError'> {
  index: number
  total: number
  row: PriceRow
  basePrice: number | null
  isBase: boolean
  duplicate: boolean
  onMove(dir: -1 | 1): void
  onRemove(): void
  onDefault(): void
  onActive(on: boolean): void
}

function PriceRowEditor({ index, total, row, basePrice, isBase, duplicate, control, register, setValue, errors, onMove, onRemove, onDefault, onActive }: RowProps) {
  const e = errors.prices?.[index]
  const textError = Boolean(e?.label || e?.labelEn || e?.badge || e?.badgeEn)
  const [expanded, setExpanded] = useState(Boolean(row.label || row.labelEn || row.badge || row.badgeEn))
  const open = expanded || textError
  const lifetime = row.interval === 'lifetime'
  const cycle = toCycle(row)
  const perMonth = monthlyPrice(cycle)
  const discount = perMonth !== null && basePrice ? Math.round((1 - perMonth / basePrice) * 100) : null
  const name = cycle.intervalCount > 0 || lifetime ? cycleLabel(row.interval, cycle.intervalCount) : `Chu kỳ ${index + 1}`
  const id = (field: string) => `price-${index}-${field}`

  return (
    <li className={row.isActive ? 'price-row' : 'price-row off'}>
      <div className="price-row-head">
        <span className="price-row-index">{index + 1}</span>
        <div className="price-row-title">
          <b>{row.label || name}</b>
          {row.isDefault && row.isActive && (
            <Badge tone="purple" noDot>
              Mặc định
            </Badge>
          )}
          {!row.isActive && (
            <Badge tone="gray" noDot>
              Đang tắt
            </Badge>
          )}
          {!row.priceId && (
            <Badge tone="blue" noDot>
              Mới
            </Badge>
          )}
        </div>
        <div className="price-row-tools">
          <IconButton icon={ArrowUp} label={`Đưa chu kỳ ${index + 1} lên`} disabled={index === 0} onClick={() => onMove(-1)} />
          <IconButton icon={ArrowDown} label={`Đưa chu kỳ ${index + 1} xuống`} disabled={index === total - 1} onClick={() => onMove(1)} />
          <IconButton icon={Trash2} label={`Xoá chu kỳ ${index + 1}`} danger onClick={onRemove} />
        </div>
      </div>

      <div className="price-grid">
        <Field label="Số" htmlFor={id('count')} required={!lifetime} error={e?.intervalCount?.message}>
          <Input
            id={id('count')}
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_INTERVAL_COUNT}
            step={1}
            disabled={lifetime}
            invalid={Boolean(e?.intervalCount)}
            {...register(`prices.${index}.intervalCount`)}
          />
        </Field>
        <Field label="Đơn vị" htmlFor={id('interval')} error={e?.interval?.message}>
          <Controller
            control={control}
            name={`prices.${index}.interval`}
            render={({ field }) => (
              <Select
                id={id('interval')}
                value={field.value}
                options={INTERVAL_OPTIONS}
                searchable={false}
                invalid={Boolean(e?.interval)}
                onChange={(v) => {
                  field.onChange(v)
                  if (v === 'lifetime') setValue(`prices.${index}.intervalCount`, '1', { shouldDirty: true, shouldValidate: Boolean(e?.intervalCount) })
                }}
              />
            )}
          />
        </Field>
        <Field label="Giá bán" htmlFor={id('price')} required error={e?.price?.message}>
          <Input
            id={id('price')}
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            suffix="₫"
            placeholder="99000"
            invalid={Boolean(e?.price)}
            {...register(`prices.${index}.price`)}
          />
        </Field>
        <Field label="Giá gạch ngang" htmlFor={id('compare')} error={e?.compareAtPrice?.message}>
          <Input
            id={id('compare')}
            type="number"
            inputMode="numeric"
            min={0}
            step={1000}
            suffix="₫"
            placeholder="Không có"
            invalid={Boolean(e?.compareAtPrice)}
            {...register(`prices.${index}.compareAtPrice`)}
          />
        </Field>
      </div>

      <div className="price-computed" aria-live="polite">
        {cycle.price > 0 ? <b>{formatVnd(cycle.price)}</b> : <span className="mo">Chưa nhập giá</span>}
        {perMonth !== null && !(row.interval === 'month' && cycle.intervalCount === 1) && <span>≈ {formatVnd(perMonth)}/tháng</span>}
        {isBase && <span className="mo">Giá tháng làm mốc so sánh</span>}
        {discount !== null && discount > 0 && <Badge tone="green" noDot>{`Rẻ hơn ${discount}% so với giá tháng`}</Badge>}
        {discount !== null && discount < 0 && <Badge tone="orange" noDot>{`Đắt hơn ${-discount}% so với giá tháng`}</Badge>}
        {duplicate && <Badge tone="yellow" noDot>Trùng thời hạn với chu kỳ khác</Badge>}
      </div>

      <div className="price-options">
        <label className={row.isActive ? 'price-default' : 'price-default disabled'}>
          <input type="radio" name="plan-default-price" checked={row.isActive && row.isDefault} disabled={!row.isActive} onChange={onDefault} />
          Chọn sẵn trên trang Bảng giá
        </label>
        <Switch checked={row.isActive} onChange={onActive} label="Đang bật" />
        <LinkButton aria-expanded={open} onClick={() => setExpanded(!open)}>
          Nhãn & huy hiệu <Icon icon={ChevronDown} className={open ? 'price-caret open' : 'price-caret'} />
        </LinkButton>
      </div>

      {open && (
        <div className="price-texts">
          <FormRow>
            <Field label="Nhãn" htmlFor={id('label')} error={e?.label?.message} hint={`Để trống thì hiện “${name}”`}>
              <Input id={id('label')} placeholder="Vd: Gói học kỳ" invalid={Boolean(e?.label)} {...register(`prices.${index}.label`)} />
            </Field>
            <Field label="Nhãn (tiếng Anh)" htmlFor={id('label-en')} error={e?.labelEn?.message}>
              <Input id={id('label-en')} placeholder="Vd: Semester pass" invalid={Boolean(e?.labelEn)} {...register(`prices.${index}.labelEn`)} />
            </Field>
          </FormRow>
          <FormRow>
            <Field label="Huy hiệu" htmlFor={id('badge')} error={e?.badge?.message}>
              <Input id={id('badge')} placeholder="Vd: Tiết kiệm 20%" invalid={Boolean(e?.badge)} {...register(`prices.${index}.badge`)} />
            </Field>
            <Field label="Huy hiệu (tiếng Anh)" htmlFor={id('badge-en')} error={e?.badgeEn?.message}>
              <Input id={id('badge-en')} placeholder="Vd: Save 20%" invalid={Boolean(e?.badgeEn)} {...register(`prices.${index}.badgeEn`)} />
            </Field>
          </FormRow>
        </div>
      )}
    </li>
  )
}
