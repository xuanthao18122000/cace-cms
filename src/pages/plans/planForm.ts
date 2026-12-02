import { z } from 'zod'
import type { Plan, PlanInput, PlanInterval, PlanPrice, PlanPriceInput } from '@/types'

export const MAX_FEATURES = 20
export const MAX_FEATURE_LENGTH = 200
export const MAX_CASE_LIMIT = 10_000
export const MAX_PRICE = 100_000_000
export const MAX_INTERVAL_COUNT = 120
export const MAX_PRICES = 20
export const MAX_TIER = 1000
const MAX_COMPARE_PRICE = 1_000_000_000
const MAX_LABEL = 80
const MAX_BADGE = 60

/** Mỗi dòng một quyền lợi, bỏ dòng trống */
const toLines = (v: string) =>
  v
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

const featuresSchema = z.string().superRefine((v, ctx) => {
  const lines = toLines(v)
  if (lines.length > MAX_FEATURES) ctx.addIssue({ code: 'custom', message: `Tối đa ${MAX_FEATURES} dòng quyền lợi` })
  const long = lines.findIndex((l) => l.length > MAX_FEATURE_LENGTH)
  if (long >= 0) ctx.addIssue({ code: 'custom', message: `Dòng ${long + 1} dài quá ${MAX_FEATURE_LENGTH} ký tự` })
})

const intString = (v: string) => /^\d+$/.test(v.trim())

/** Một chu kỳ giá. Số giữ dạng chuỗi; kiểm tra ở planSchema (gói mặc định bỏ qua chu kỳ giá) */
const priceRow = z.object({
  /** '' = chu kỳ mới */
  priceId: z.string(),
  interval: z.enum(['day', 'month', 'year', 'lifetime']),
  intervalCount: z.string().trim(),
  price: z.string().trim(),
  compareAtPrice: z.string().trim(),
  label: z.string().trim(),
  labelEn: z.string().trim(),
  badge: z.string().trim(),
  badgeEn: z.string().trim(),
  isActive: z.boolean(),
  isDefault: z.boolean(),
})
export type PriceRow = z.infer<typeof priceRow>

export const planSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^[a-z0-9-]{2,40}$/, 'Mã gói gồm 2–40 ký tự a-z, 0-9, gạch ngang'),
    name: z.string().trim().min(1, 'Nhập tên gói').max(80, 'Tối đa 80 ký tự'),
    nameEn: z.string().trim().max(80, 'Tối đa 80 ký tự'),
    tagline: z.string().trim().max(200, 'Tối đa 200 ký tự'),
    taglineEn: z.string().trim().max(200, 'Tối đa 200 ký tự'),
    tier: z.string().trim(),
    prices: z.array(priceRow),
    features: featuresSchema,
    featuresEn: featuresSchema,
    permissions: z.array(z.string()),
    /** Bật → gửi caseLimit = null */
    unlimitedCases: z.boolean(),
    caseLimit: z.string().trim(),
    caseLimitPeriod: z.enum(['total', 'month']),
    isDefault: z.boolean(),
    isHighlighted: z.boolean(),
    isActive: z.boolean(),
    sortOrder: z
      .string()
      .trim()
      .refine(intString, 'Nhập số nguyên')
      .refine((v) => Number(v) <= 1000, 'Tối đa 1000'),
  })
  .superRefine((v, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
    // Lượt giải áp dụng cho mọi gói, kể cả gói mặc định
    if (!v.unlimitedCases && (!intString(v.caseLimit) || Number(v.caseLimit) < 1 || Number(v.caseLimit) > MAX_CASE_LIMIT))
      issue(['caseLimit'], 'Nhập số lượt từ 1 đến 10.000')
    // Gói mặc định: miễn phí, bậc 0, không có chu kỳ giá
    if (v.isDefault) return
    if (!intString(v.tier) || Number(v.tier) < 1 || Number(v.tier) > MAX_TIER) issue(['tier'], `Gói trả phí có bậc từ 1 đến ${MAX_TIER}`)

    // Cùng luật với máy chủ: có ít nhất một chu kỳ đang bật, đúng một chu kỳ mặc định trong số đang bật
    const active = v.prices.filter((p) => p.isActive)
    if (active.length === 0) issue(['prices'], 'Gói trả phí cần ít nhất một chu kỳ giá đang bật')
    else if (active.filter((p) => p.isDefault).length !== 1) issue(['prices'], 'Chọn đúng một chu kỳ mặc định trong các chu kỳ đang bật')
    if (v.prices.length > MAX_PRICES) issue(['prices'], `Tối đa ${MAX_PRICES} chu kỳ giá`)

    v.prices.forEach((p, i) => {
      const at = (name: keyof PriceRow, message: string) => issue(['prices', i, name], message)
      if (p.interval !== 'lifetime' && (!intString(p.intervalCount) || Number(p.intervalCount) < 1 || Number(p.intervalCount) > MAX_INTERVAL_COUNT))
        at('intervalCount', `Từ 1 đến ${MAX_INTERVAL_COUNT}`)
      if (!intString(p.price) || Number(p.price) < 1) at('price', 'Nhập giá lớn hơn 0 (số nguyên VNĐ)')
      else if (Number(p.price) > MAX_PRICE) at('price', 'Tối đa 100.000.000 ₫')
      if (p.compareAtPrice) {
        if (!intString(p.compareAtPrice)) at('compareAtPrice', 'Nhập số nguyên (VNĐ)')
        else if (intString(p.price) && Number(p.compareAtPrice) <= Number(p.price)) at('compareAtPrice', 'Phải lớn hơn giá bán')
        else if (Number(p.compareAtPrice) > MAX_COMPARE_PRICE) at('compareAtPrice', 'Tối đa 1.000.000.000 ₫')
      }
      for (const f of ['label', 'labelEn'] as const) if (p[f].length > MAX_LABEL) at(f, `Tối đa ${MAX_LABEL} ký tự`)
      for (const f of ['badge', 'badgeEn'] as const) if (p[f].length > MAX_BADGE) at(f, `Tối đa ${MAX_BADGE} ký tự`)
    })
  })
export type PlanFormValues = z.infer<typeof planSchema>

/** Trường đơn của form nhận lỗi máy chủ (lỗi chu kỳ giá xử lý riêng: priceErrorPath) */
export const PLAN_FIELDS = [
  'code',
  'name',
  'nameEn',
  'tagline',
  'taglineEn',
  'tier',
  'features',
  'featuresEn',
  'permissions',
  'caseLimit',
  'caseLimitPeriod',
  'isDefault',
  'isHighlighted',
  'isActive',
  'sortOrder',
] as const

const ROW_FIELDS = ['interval', 'intervalCount', 'price', 'compareAtPrice', 'label', 'labelEn', 'badge', 'badgeEn'] as const
type RowField = (typeof ROW_FIELDS)[number]

/**
 * Lỗi máy chủ của chu kỳ giá ("prices.1.price", "prices[1].price", "prices") → ô tương ứng.
 * field = null: lỗi không thuộc ô nào, hiện chung ở đầu thẻ. Trả undefined khi không phải lỗi chu kỳ giá.
 */
export function priceErrorPath(key: string): { index: number | null; field: RowField | null } | undefined {
  const [head, index, field] = key.split(/[.[\]]+/).filter(Boolean)
  if (head !== 'prices') return undefined
  if (index === undefined || !/^\d+$/.test(index)) return { index: null, field: null }
  return { index: Number(index), field: ROW_FIELDS.find((f) => f === field) ?? null }
}

const toRow = (p: PlanPrice): PriceRow => ({
  priceId: p.id,
  interval: p.interval,
  intervalCount: String(p.intervalCount),
  price: String(p.price),
  compareAtPrice: p.compareAtPrice === null ? '' : String(p.compareAtPrice),
  label: p.label ?? '',
  labelEn: p.labelEn ?? '',
  badge: p.badge ?? '',
  badgeEn: p.badgeEn ?? '',
  isActive: p.isActive,
  isDefault: p.isDefault,
})

export const newRow = (interval: PlanInterval, count: number, isDefault: boolean): PriceRow => ({
  priceId: '',
  interval,
  intervalCount: String(count),
  price: '',
  compareAtPrice: '',
  label: '',
  labelEn: '',
  badge: '',
  badgeEn: '',
  isActive: true,
  isDefault,
})

export function toPlanValues(plan: Plan | null, nextSortOrder: number): PlanFormValues {
  return {
    code: plan?.code ?? '',
    name: plan?.name ?? '',
    nameEn: plan?.nameEn ?? '',
    tagline: plan?.tagline ?? '',
    taglineEn: plan?.taglineEn ?? '',
    tier: String(plan?.tier ?? 1),
    prices: plan ? [...(plan.prices ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map(toRow) : [newRow('month', 1, true)],
    features: (plan?.features ?? []).join('\n'),
    featuresEn: (plan?.featuresEn ?? []).join('\n'),
    permissions: plan?.permissions ?? [],
    unlimitedCases: plan?.caseLimit == null,
    caseLimit: plan?.caseLimit != null ? String(plan.caseLimit) : '',
    caseLimitPeriod: plan?.caseLimitPeriod ?? 'total',
    isDefault: plan?.isDefault ?? false,
    isHighlighted: plan?.isHighlighted ?? false,
    isActive: plan?.isActive ?? true,
    sortOrder: String(plan?.sortOrder ?? nextSortOrder),
  }
}

const toPriceInput = (p: PriceRow, index: number): PlanPriceInput => ({
  ...(p.priceId ? { id: p.priceId } : {}),
  label: p.label || null,
  labelEn: p.labelEn || null,
  interval: p.interval,
  intervalCount: p.interval === 'lifetime' ? 1 : Number(p.intervalCount),
  price: Number(p.price),
  compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
  badge: p.badge || null,
  badgeEn: p.badgeEn || null,
  isDefault: p.isActive && p.isDefault,
  isActive: p.isActive,
  sortOrder: index,
})

export const toPlanInput = (v: PlanFormValues): PlanInput => ({
  code: v.code,
  name: v.name,
  nameEn: v.nameEn || null,
  tagline: v.tagline || null,
  taglineEn: v.taglineEn || null,
  tier: v.isDefault ? 0 : Number(v.tier),
  prices: v.isDefault ? [] : v.prices.map(toPriceInput),
  features: toLines(v.features),
  featuresEn: toLines(v.featuresEn),
  permissions: v.permissions,
  // null (không phải bỏ trống) để máy chủ xoá giới hạn cũ
  caseLimit: v.unlimitedCases ? null : Number(v.caseLimit),
  caseLimitPeriod: v.caseLimitPeriod,
  isDefault: v.isDefault,
  isHighlighted: v.isHighlighted,
  isActive: v.isDefault ? true : v.isActive,
  sortOrder: Number(v.sortOrder),
})
